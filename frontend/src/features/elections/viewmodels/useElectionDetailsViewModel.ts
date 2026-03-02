// ── useElectionDetailsViewModel ─────────────────────────────────────────────────
// ViewModel for ElectionDetailsPage.
// Reads election ID from the route, orchestrates service calls for full details.
// Exposes clean, view-friendly properties — no ethers types, no contract logic.

import { useState, useEffect, useCallback } from 'react'
import { type Log, id } from 'ethers'
import { useContracts } from '@/web3/useContracts'
import { fetchElectionDetails, fetchBallotAddress } from '../services/elections.service'
import type { Election } from '../models/election.types'
import type { Candidate } from '../models/candidate.types'
import logger from '@/logger'

const log = logger.withContext('useElectionDetailsViewModel')

export interface ElectionDetailsViewModel {
  /** The resolved election domain model, null while loading */
  election: Election | null
  /** All candidates for this election, empty while loading */
  candidates: Candidate[]
  /** Resolved ballot contract address for shard 0, null while loading */
  ballotAddress: string | null
  /** True while any contract call is in flight */
  isLoading: boolean
  /** Error message if any call failed, null otherwise */
  error: string | null
}

const TOPIC_VOTE_CAST = id('VoteCast(address,uint256)')
const TOPIC_ELECTION_STARTED = id('ElectionStarted(uint256)')
const TOPIC_ELECTION_FINALIZED = id('ElectionFinalized(uint256)')

function parseIndexedElectionId(log: Log): number | null {
  const maybeTopic = log.topics[1]
  if (!maybeTopic) return null

  try {
    return Number(BigInt(maybeTopic))
  } catch {
    return null
  }
}

export function useElectionDetailsViewModel(electionId: number): ElectionDetailsViewModel {
  const { electionManager, candidateRegistry, resultAggregator, eventProvider } = useContracts()

  const [election, setElection] = useState<Election | null>(null)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [ballotAddress, setBallotAddress] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshElectionDetails = useCallback(
    async (mode: 'initial' | 'event') => {
      if (isNaN(electionId) || electionId < 0) {
        const msg = `Invalid election ID: ${electionId}`
        log.warn(msg, { electionId })
        setError(msg)
        return
      }

      if (!electionManager || !candidateRegistry || !resultAggregator) {
        const msg = 'One or more required contracts are unavailable — check .env for missing addresses'
        log.error(msg)
        setError(msg)
        return
      }

      const isInitial = mode === 'initial'

      if (isInitial) {
        setIsLoading(true)
        setError(null)
        setElection(null)
        setCandidates([])
        setBallotAddress(null)
      }

      try {
        const [details, ballot] = await Promise.all([
          fetchElectionDetails(
            electionManager,
            candidateRegistry,
            resultAggregator,
            electionId,
          ),
          fetchBallotAddress(electionManager, electionId, 0).catch((err: unknown) => {
            const msg = err instanceof Error ? err.message : String(err)
            log.warn(`Could not resolve ballot address (non-fatal)`, { electionId, error: msg })
            return null
          }),
        ])

        setElection(details.election)
        setCandidates(details.candidates)
        setBallotAddress(ballot)

        if (isInitial) {
          log.success(`Election details ready`, {
            electionId,
            state: details.election.state,
            candidateCount: details.candidates.length,
            ballotAddress: ballot,
          })
        } else {
          log.info('Election details refreshed from event', {
            electionId,
            state: details.election.state,
            candidateCount: details.candidates.length,
            ballotAddress: ballot,
          })
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        log.error(`Failed to fetch election details`, { electionId, error: message, mode })
        setError(message)
      } finally {
        if (isInitial) {
          setIsLoading(false)
        }
      }
    },
    [electionId, electionManager, candidateRegistry, resultAggregator],
  )

  useEffect(() => {
    if (isNaN(electionId) || electionId < 0) {
      const msg = `Invalid election ID: ${electionId}`
      log.warn(msg, { electionId })
      setError(msg)
      return
    }

    async function load() {
      log.info(`Fetching election details on mount/id-change`, { electionId })
      await refreshElectionDetails('initial')
    }

    void load()

    return () => {
      log.info('useElectionDetailsViewModel cleanup — initial load effect', { electionId })
    }
  }, [electionId, refreshElectionDetails])

  useEffect(() => {
    if (isNaN(electionId) || electionId < 0) {
      return
    }

    if (!electionManager) {
      log.warn('ElectionManager contract unavailable — event listeners not registered', { electionId })
      return
    }

    const electionManagerAddress = String(electionManager.target)
    const electionFilterStarted = { address: electionManagerAddress, topics: [TOPIC_ELECTION_STARTED] }
    const electionFilterFinalized = { address: electionManagerAddress, topics: [TOPIC_ELECTION_FINALIZED] }

    const onElectionStarted = (logEvent: Log) => {
      const eventElectionId = parseIndexedElectionId(logEvent)
      if (eventElectionId !== null && eventElectionId !== electionId) return

      log.info('ElectionStarted event received — refreshing state and totals', {
        electionId,
        txHash: logEvent.transactionHash,
      })
      void refreshElectionDetails('event')
    }

    const onElectionFinalized = (logEvent: Log) => {
      const eventElectionId = parseIndexedElectionId(logEvent)
      if (eventElectionId !== null && eventElectionId !== electionId) return

      log.info('ElectionFinalized event received — refreshing state and totals', {
        electionId,
        txHash: logEvent.transactionHash,
      })
      void refreshElectionDetails('event')
    }

    eventProvider.on(electionFilterStarted, onElectionStarted)
    eventProvider.on(electionFilterFinalized, onElectionFinalized)

    const ballotFilter = ballotAddress
      ? { address: ballotAddress, topics: [TOPIC_VOTE_CAST] }
      : null

    const onVoteCast = (logEvent: Log) => {
      log.info('VoteCast event received — refreshing state and totals', {
        electionId,
        ballotAddress,
        txHash: logEvent.transactionHash,
      })
      void refreshElectionDetails('event')
    }

    if (ballotFilter) {
      eventProvider.on(ballotFilter, onVoteCast)
    }

    return () => {
      eventProvider.off(electionFilterStarted, onElectionStarted)
      eventProvider.off(electionFilterFinalized, onElectionFinalized)
      if (ballotFilter) {
        eventProvider.off(ballotFilter, onVoteCast)
      }

      log.info('useElectionDetailsViewModel cleanup — event listeners removed', { electionId })
    }
  }, [electionId, electionManager, ballotAddress, eventProvider, refreshElectionDetails])

  return { election, candidates, ballotAddress, isLoading, error }
}
