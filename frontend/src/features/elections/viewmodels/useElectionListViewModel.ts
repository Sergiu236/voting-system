// ── useElectionListViewModel ────────────────────────────────────────────────────
// ViewModel for the ElectionsPage.
// Orchestrates user input + service call + state management.
// Exposes only clean, view-friendly properties to the UI layer.

import { useState, useCallback } from 'react'
import { useContracts } from '@/web3/useContracts'
import { fetchElectionState } from '../services/elections.service'
import type { Election } from '../models/election.types'
import logger from '@/logger'

const log = logger.withContext('useElectionListViewModel')

export interface ElectionListViewModel {
  /** Current value of the election ID input */
  electionIdInput: string
  /** Update the input value */
  setElectionIdInput: (value: string) => void
  /** Trigger load — calls the service */
  load: () => Promise<void>
  /** Fetched election, null if not loaded yet */
  election: Election | null
  /** True while the contract call is in flight */
  isLoading: boolean
  /** Error message string if the call failed, null otherwise */
  error: string | null
}

export function useElectionListViewModel(): ElectionListViewModel {
  const { electionManager } = useContracts()

  const [electionIdInput, setElectionIdInput] = useState<string>('1')
  const [election, setElection] = useState<Election | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const parsed = parseInt(electionIdInput, 10)
    if (isNaN(parsed) || parsed < 0) {
      const msg = `Invalid election ID: "${electionIdInput}"`
      log.warn(msg, { electionIdInput })
      setError(msg)
      return
    }

    if (!electionManager) {
      const msg = 'ElectionManager contract not available — check .env'
      log.error(msg)
      setError(msg)
      return
    }

    log.info(`Loading election state from UI action`, { electionId: parsed })
    setIsLoading(true)
    setError(null)
    setElection(null)

    try {
      const result = await fetchElectionState(electionManager, parsed)
      setElection(result)
      log.success(`Election loaded successfully`, { electionId: parsed, state: result.state })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      log.error(`Failed to load election`, { electionId: parsed, error: message })
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [electionManager, electionIdInput])

  return {
    electionIdInput,
    setElectionIdInput,
    load,
    election,
    isLoading,
    error,
  }
}
