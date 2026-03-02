// ── useVoteViewModel ────────────────────────────────────────────────────────────
// ViewModel for the voting action on ElectionDetailsPage.
// One instance per page — tracks which candidate is being voted for,
// voter credentials (index / hash / proof), and the full tx lifecycle.
// No JSX, no contract calls — delegates entirely to elections.service.ts.

import { useState, useCallback } from 'react'
import { useWallet } from '@/web3/useWallet'
import { castVote } from '../services/elections.service'
import type { TxState } from '@/types/tx.types'
import { INITIAL_TX_STATE } from '@/types/tx.types'
import logger from '@/logger'

const log = logger.withContext('useVoteViewModel')

// ── Voter credential inputs (managed by this ViewModel) ───────────────────────

export interface VoterCredentials {
  /** Voter index in the Merkle tree (string so it binds to input) */
  index: string
  /** bytes32 leaf hash as a hex string — e.g. "0xabc..." */
  voterHash: string
  /** Comma-separated bytes32 hex strings forming the Merkle proof */
  proofRaw: string
}

// ── ViewModel public shape ─────────────────────────────────────────────────────

export interface VoteViewModel {
  /** Current voter credentials (bound to form inputs) */
  credentials: VoterCredentials
  /** Update a single credential field */
  setCredential: <K extends keyof VoterCredentials>(key: K, value: string) => void

  /** Submit a vote for the given candidateId using stored credentials */
  vote: (candidateId: number) => Promise<void>
  /** Reset tx state to idle (keep credentials) */
  reset: () => void

  /** Transaction lifecycle state */
  txState: TxState
  /** Which candidateId the in-flight tx is for (null when idle/done) */
  pendingCandidateId: number | null
  /** Which candidateId succeeded on the last confirmed tx */
  successCandidateId: number | null
}

const DEFAULT_CREDENTIALS: VoterCredentials = {
  index: '0',
  voterHash: '0x0000000000000000000000000000000000000000000000000000000000000000',
  proofRaw: '',
}

export function useVoteViewModel(ballotAddress: string | null): VoteViewModel {
  const { signer } = useWallet()

  const [credentials, setCredentials] = useState<VoterCredentials>(DEFAULT_CREDENTIALS)
  const [txState, setTxState] = useState<TxState>(INITIAL_TX_STATE)
  const [pendingCandidateId, setPendingCandidateId] = useState<number | null>(null)
  const [successCandidateId, setSuccessCandidateId] = useState<number | null>(null)

  const setCredential = useCallback(
    <K extends keyof VoterCredentials>(key: K, value: string) => {
      setCredentials((prev) => ({ ...prev, [key]: value }))
    },
    [],
  )

  const vote = useCallback(
    async (candidateId: number) => {
      if (!ballotAddress) {
        const msg = 'No ballot address available — election may not be active yet'
        log.warn(msg, { candidateId })
        setTxState({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: msg })
        return
      }

      if (!signer) {
        const msg = 'Wallet not connected — please connect MetaMask to vote'
        log.warn(msg, { candidateId })
        setTxState({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: msg })
        return
      }

      const parsedIndex = parseInt(credentials.index, 10)
      if (isNaN(parsedIndex) || parsedIndex < 0) {
        const msg = `Invalid voter index: "${credentials.index}"`
        log.warn(msg)
        setTxState({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: msg })
        return
      }

      // Parse comma-separated proof array, filter empty strings
      const proof = credentials.proofRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

      log.info(`Initiating vote`, { ballotAddress, candidateId, index: parsedIndex, proofLength: proof.length })

      setTxState({ status: 'pending', isPending: true, isSuccess: false, txHash: null, error: null })
      setPendingCandidateId(candidateId)
      setSuccessCandidateId(null)

      try {
        const receipt = await castVote(
          ballotAddress,
          signer,
          parsedIndex,
          credentials.voterHash,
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
        setSuccessCandidateId(candidateId)
        setPendingCandidateId(null)
        log.success(`Vote flow complete`, { hash: receipt.hash, candidateId })
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        log.error(`Vote flow failed`, { candidateId, error: message })
        setTxState({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: message })
        setPendingCandidateId(null)
      }
    },
    [ballotAddress, signer, credentials],
  )

  const reset = useCallback(() => {
    log.info('Vote state reset')
    setTxState(INITIAL_TX_STATE)
    setPendingCandidateId(null)
    setSuccessCandidateId(null)
  }, [])

  return {
    credentials,
    setCredential,
    vote,
    reset,
    txState,
    pendingCandidateId,
    successCandidateId,
  }
}
