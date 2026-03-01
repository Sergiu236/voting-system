// ── Elections Service (Infrastructure layer) ───────────────────────────────────
// All blockchain reads live here.
// Accepts contract instances from useContracts — no React, no UI logic.
// Returns typed domain models, never raw ethers types.

import type { Contract } from 'ethers'
import type { Election, ElectionState } from '../models/election.types'
import type { Candidate } from '../models/candidate.types'
import logger from '@/logger'

const log = logger.withContext('ElectionsService')

// ── Helpers ────────────────────────────────────────────────────────────────────

function mapElectionState(raw: number): ElectionState {
  switch (raw) {
    case 0: return 'Created'
    case 1: return 'Active'
    case 2: return 'Finalized'
    default: return 'Unknown'
  }
}

// ── Election state ─────────────────────────────────────────────────────────────

/**
 * Fetch the on-chain state for a single election.
 * @param electionManager - ElectionManager contract instance
 * @param id              - Election ID (>= 0)
 */
export async function fetchElectionState(
  electionManager: Contract,
  id: number,
): Promise<Election> {
  log.info(`Fetching election state`, { electionId: id })
  try {
    const raw: bigint = await electionManager.getElectionState(BigInt(id))
    const stateRaw = Number(raw)
    const state = mapElectionState(stateRaw)
    const election: Election = { id, state, stateRaw }
    log.success(`Election state fetched`, { electionId: id, state, stateRaw })
    return election
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    log.error(`Failed to fetch election state`, { electionId: id, error: message })
    throw err
  }
}

// ── Candidates ─────────────────────────────────────────────────────────────────

/**
 * Fetch all candidates for an election, enriched with party, names and total votes.
 * @param candidateRegistry - CandidateRegistry contract instance
 * @param resultAggregator  - ResultAggregator contract instance
 * @param electionId        - Election ID
 */
export async function fetchElectionCandidates(
  candidateRegistry: Contract,
  resultAggregator: Contract,
  electionId: number,
): Promise<Candidate[]> {
  log.info(`Fetching candidates for election`, { electionId })

  try {
    // 1. Get list of candidate IDs registered for this election
    const rawIds: bigint[] = await candidateRegistry.getCandidates(BigInt(electionId))
    const ids = rawIds.map(Number)
    log.info(`Candidate IDs retrieved`, { electionId, count: ids.length, ids })

    if (ids.length === 0) {
      log.warn(`No candidates found for election`, { electionId })
      return []
    }

    // 2. Fetch party, names, and vote totals in parallel for each candidate
    const candidates: Candidate[] = await Promise.all(
      ids.map(async (candidateId): Promise<Candidate> => {
        const [party, names, totalVotesBigInt] = await Promise.all([
          candidateRegistry.getParty(BigInt(candidateId)) as Promise<string>,
          candidateRegistry.getCandidateNames(BigInt(candidateId)) as Promise<string[]>,
          resultAggregator.getTotalVotes(
            BigInt(electionId),
            BigInt(candidateId),
          ) as Promise<bigint>,
        ])

        const totalVotes = Number(totalVotesBigInt)
        log.info(`Candidate data fetched`, { electionId, candidateId, party, totalVotes })

        return { id: candidateId, party, names, totalVotes }
      }),
    )

    log.success(`All candidates fetched`, { electionId, count: candidates.length })
    return candidates
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    log.error(`Failed to fetch candidates`, { electionId, error: message })
    throw err
  }
}

// ── Combined election details ──────────────────────────────────────────────────

export interface ElectionDetails {
  election: Election
  candidates: Candidate[]
}

/**
 * Fetch full election details: state + candidates + votes.
 */
export async function fetchElectionDetails(
  electionManager: Contract,
  candidateRegistry: Contract,
  resultAggregator: Contract,
  electionId: number,
): Promise<ElectionDetails> {
  log.info(`Fetching full election details`, { electionId })

  const [election, candidates] = await Promise.all([
    fetchElectionState(electionManager, electionId),
    fetchElectionCandidates(candidateRegistry, resultAggregator, electionId),
  ])

  log.success(`Election details complete`, {
    electionId,
    state: election.state,
    candidateCount: candidates.length,
  })

  return { election, candidates }
}
