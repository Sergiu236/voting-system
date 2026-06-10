import { useState, useEffect, useCallback } from 'react'
import { useContracts } from '@/web3/useContracts'
import { useWallet } from '@/web3/useWallet'
import {
  fetchElectionState,
  fetchElectionCandidates,
  fetchBallotAddress,
  castVote,
} from '../services/elections.service'
import { generateProof } from '../services/proof.service'
import type { Election } from '../models/election.types'
import type { Candidate } from '../models/candidate.types'
import type { TxState } from '@/types/tx.types'
import { INITIAL_TX_STATE } from '@/types/tx.types'
import logger from '@/logger'

const log = logger.withContext('useVoterPageViewModel')

const ELECTION_STORAGE_KEY = 'admin.elections'

interface StoredElection {
  id: number
  name: string
  shardCount?: number
}

export interface ElectionWithCandidates {
  election: Election
  
  electionName: string
  candidates: Candidate[]
  
  shardCount: number
}

export interface PendingVote {
  electionId: number
  candidateId: number
  
  candidateName: string
}

export interface VoterPageViewModel {
  
  electionsWithCandidates: ElectionWithCandidates[]
  
  isLoading: boolean
  
  error: string | null

  pendingVote: PendingVote | null
  openVoteConfirmation: (electionId: number, candidateId: number, candidateName: string) => void
  cancelVote: () => void
  confirmVote: () => Promise<void>

  isVoting: boolean
  
  voteError: string | null
  
  txState: TxState
  
  resetVoteState: () => void

  votedElections: Record<number, number>
  
  pendingElectionId: number | null
}

function readStoredElections(): StoredElection[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(ELECTION_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is StoredElection =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as StoredElection).id === 'number',
    )
  } catch {
    return []
  }
}

export function useVoterPageViewModel(): VoterPageViewModel {
  const { electionManager, candidateRegistry, resultAggregator } = useContracts()
  const { signer, account } = useWallet()

  const [electionsWithCandidates, setElectionsWithCandidates] = useState<
    ElectionWithCandidates[]
  >([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [pendingVote, setPendingVote] = useState<PendingVote | null>(null)
  const [isVoting, setIsVoting] = useState(false)
  const [voteError, setVoteError] = useState<string | null>(null)
  const [txState, setTxState] = useState<TxState>(INITIAL_TX_STATE)
  const [votedElections, setVotedElections] = useState<Record<number, number>>({})
  const [pendingElectionId, setPendingElectionId] = useState<number | null>(null)

  const loadActiveElections = useCallback(async () => {
    if (!electionManager || !candidateRegistry || !resultAggregator) {
      log.warn('Contracts unavailable — skipping election load')
      setError('Contracts unavailable — check .env configuration')
      return
    }

    const stored = readStoredElections()

    if (stored.length === 0) {
      log.info('No elections found in local storage')
      setElectionsWithCandidates([])
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const settled: ElectionWithCandidates[] = []

      await Promise.all(
        stored.map(async (storedElection) => {
          try {
            const election = await fetchElectionState(electionManager, storedElection.id)

            if (election.state !== 'Active') {
              log.info(`Election ${storedElection.id} is not Active — skipping`, {
                state: election.state,
              })
              return
            }

            const candidates = await fetchElectionCandidates(
              candidateRegistry,
              resultAggregator,
              storedElection.id,
            )

            settled.push({
              election,
              electionName: storedElection.name ?? `Election #${storedElection.id}`,
              candidates,
              shardCount: storedElection.shardCount ?? 1,
            })
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err)
            log.warn(`Failed to load election ${storedElection.id} — skipping`, { error: msg })
          }
        }),
      )

      settled.sort((a, b) => a.election.id - b.election.id)
      setElectionsWithCandidates(settled)
      log.success('Active elections loaded', { count: settled.length })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      log.error('Failed to load active elections', { error: message })
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [electionManager, candidateRegistry, resultAggregator])

  useEffect(() => {
    void loadActiveElections()
  }, [loadActiveElections])

  const openVoteConfirmation = useCallback(
    (electionId: number, candidateId: number, candidateName: string) => {
      setVoteError(null)
      setPendingVote({ electionId, candidateId, candidateName })
      log.info('Vote confirmation dialog opened', { electionId, candidateId, candidateName })
    },
    [],
  )

  const cancelVote = useCallback(() => {
    setPendingVote(null)
    setVoteError(null)
    log.info('Vote cancelled by user')
  }, [])

  const confirmVote = useCallback(async () => {
    if (!pendingVote) return

    const { electionId, candidateId } = pendingVote

    if (!signer) {
      setVoteError('Wallet not connected — please connect MetaMask to vote')
      return
    }
    if (!account) {
      setVoteError('Wallet account unavailable — reconnect your wallet and try again')
      return
    }
    if (!electionManager) {
      setVoteError('ElectionManager contract unavailable — check .env')
      return
    }

    setPendingVote(null)
    setIsVoting(true)
    setVoteError(null)
    setTxState({ status: 'pending', isPending: true, isSuccess: false, txHash: null, error: null })
    setPendingElectionId(electionId)

    log.info('Vote flow started', { electionId, candidateId, voterAddress: account })

    try {
      
      log.info('Requesting Merkle proof from backend', { electionId, voterAddress: account })
      const proofData = await generateProof(electionId, account)
      const { index: voterIndex, voterHash, proof } = proofData

      const electionData = electionsWithCandidates.find((e) => e.election.id === electionId)
      const shardCount = electionData?.shardCount ?? 1
      const shardId = voterIndex % shardCount

      log.info('Shard computed', {
        electionId,
        voterIndex,
        shardCount,
        shardId,
      })

      const ballotAddress = await fetchBallotAddress(electionManager, electionId, shardId)
      log.info('Ballot address resolved', { electionId, shardId, ballotAddress })

      const receipt = await castVote(
        ballotAddress,
        signer,
        voterIndex,
        voterHash,
        proof,
        candidateId,
      )

      setTxState({
        status: 'success',
        isPending: false,
        isSuccess: true,
        txHash: receipt.hash,
        error: null,
      })
      setVotedElections((prev) => ({ ...prev, [electionId]: candidateId }))
      log.success('Vote cast successfully', {
        electionId,
        candidateId,
        shardId,
        hash: receipt.hash,
      })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      log.error('Vote flow failed', { electionId, candidateId, error: message })
      setVoteError(message)
      setTxState({
        status: 'error',
        isPending: false,
        isSuccess: false,
        txHash: null,
        error: message,
      })
    } finally {
      setIsVoting(false)
      setPendingElectionId(null)
    }
  }, [pendingVote, signer, account, electionManager, electionsWithCandidates])

  const resetVoteState = useCallback(() => {
    setVoteError(null)
    setTxState(INITIAL_TX_STATE)
    log.info('Vote state reset')
  }, [])

  return {
    electionsWithCandidates,
    isLoading,
    error,
    pendingVote,
    openVoteConfirmation,
    cancelVote,
    confirmVote,
    isVoting,
    voteError,
    txState,
    resetVoteState,
    votedElections,
    pendingElectionId,
  }
}
