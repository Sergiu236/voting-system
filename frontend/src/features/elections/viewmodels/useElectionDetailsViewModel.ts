// ── useElectionDetailsViewModel ─────────────────────────────────────────────────
// ViewModel for ElectionDetailsPage.
// Reads election ID from the route, orchestrates service calls for full details.
// Exposes clean, view-friendly properties — no ethers types, no contract logic.

import { useState, useEffect } from 'react'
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

export function useElectionDetailsViewModel(electionId: number): ElectionDetailsViewModel {
  const { electionManager, candidateRegistry, resultAggregator } = useContracts()

  const [election, setElection] = useState<Election | null>(null)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [ballotAddress, setBallotAddress] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isNaN(electionId) || electionId < 0) {
      const msg = `Invalid election ID: ${electionId}`
      log.warn(msg, { electionId })
      setError(msg)
      return
    }

    let cancelled = false

    async function load() {
      log.info(`Fetching election details on mount/id-change`, { electionId })
      setIsLoading(true)
      setError(null)
      setElection(null)
      setCandidates([])
      setBallotAddress(null)

      try {
        const [details, ballot] = await Promise.all([
          fetchElectionDetails(
            electionManager,
            candidateRegistry,
            resultAggregator,
            electionId,
          ),
          fetchBallotAddress(electionManager, electionId, 0).catch((err: unknown) => {
            // Non-fatal: ballot may not exist for Created elections
            const msg = err instanceof Error ? err.message : String(err)
            log.warn(`Could not resolve ballot address (non-fatal)`, { electionId, error: msg })
            return null
          }),
        ])

        if (cancelled) {
          log.warn(`Details fetch resolved after unmount — discarding`, { electionId })
          return
        }

        setElection(details.election)
        setCandidates(details.candidates)
        setBallotAddress(ballot)
        log.success(`Election details ready`, {
          electionId,
          state: details.election.state,
          candidateCount: details.candidates.length,
          ballotAddress: ballot,
        })
      } catch (err: unknown) {
        if (cancelled) return
        const message = err instanceof Error ? err.message : String(err)
        log.error(`Failed to fetch election details`, { electionId, error: message })
        setError(message)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
      log.info(`useElectionDetailsViewModel cleanup — fetch cancelled`, { electionId })
    }
  }, [electionId, electionManager, candidateRegistry, resultAggregator])

  return { election, candidates, ballotAddress, isLoading, error }
}
