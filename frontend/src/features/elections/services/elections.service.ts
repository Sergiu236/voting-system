import type { Contract, ContractRunner } from 'ethers'
import type { Election, ElectionState } from '../models/election.types'
import type { Candidate } from '../models/candidate.types'
import type { TxReceipt } from '@/types/tx.types'
import { getBallot } from '@/contracts/contracts'
import logger from '@/logger'

const log = logger.withContext('ElectionsService')

function mapElectionState(raw: number): ElectionState {
  switch (raw) {
    case 0: return 'Created'
    case 1: return 'Active'
    case 2: return 'Finalized'
    default: return 'Unknown'
  }
}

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

export async function fetchElectionCandidates(
  candidateRegistry: Contract,
  resultAggregator: Contract,
  electionId: number,
): Promise<Candidate[]> {
  log.info(`Fetching candidates for election`, { electionId })

  try {
    
    const rawIds: bigint[] = await candidateRegistry.getCandidates(BigInt(electionId))
    const ids = rawIds.map(Number)
    log.info(`Candidate IDs retrieved`, { electionId, count: ids.length, ids })

    if (ids.length === 0) {
      log.warn(`No candidates found for election`, { electionId })
      return []
    }

    const candidates: Candidate[] = await Promise.all(
      ids.map(async (candidateId): Promise<Candidate> => {
        const [party, names, totalVotesBigInt] = await Promise.all([
          candidateRegistry.getParty(BigInt(electionId), BigInt(candidateId)) as Promise<string>,
          candidateRegistry.getCandidateNames(BigInt(electionId), BigInt(candidateId)) as Promise<string[]>,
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

export interface ElectionDetails {
  election: Election
  candidates: Candidate[]
}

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

export async function fetchBallotAddress(
  electionManager: Contract,
  electionId: number,
  shardId = 0,
): Promise<string> {
  log.info(`Fetching ballot address`, { electionId, shardId })
  try {
    const address: string = await electionManager.getBallot(
      BigInt(electionId),
      BigInt(shardId),
    )
    log.success(`Ballot address resolved`, { electionId, shardId, address })
    return address
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    log.error(`Failed to fetch ballot address`, { electionId, shardId, error: message })
    throw err
  }
}

export async function castVote(
  ballotAddress: string,
  runner: ContractRunner,
  index: number,
  voterHash: string,
  proof: string[],
  candidateId: number,
): Promise<TxReceipt> {
  log.info(`Submitting vote`, { ballotAddress, index, candidateId })

  const ballot = getBallot(ballotAddress, runner)

  try {
    const tx = await ballot.castVote(
      BigInt(index),
      voterHash,
      proof,
      BigInt(candidateId),
    )
    log.info(`Vote tx submitted — awaiting confirmation`, { hash: tx.hash, candidateId })

    const receipt = await tx.wait()
    if (!receipt) throw new Error('Transaction receipt was null — may have been dropped')

    const result: TxReceipt = {
      hash: receipt.hash,
      blockNumber: receipt.blockNumber,
      status: receipt.status ?? 0,
    }

    if (result.status === 0) {
      log.error(`Vote transaction reverted`, { hash: result.hash, candidateId })
      throw new Error(`Transaction reverted (hash: ${result.hash})`)
    }

    log.success(`Vote confirmed`, { hash: result.hash, blockNumber: result.blockNumber, candidateId })
    return result
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    log.error(`castVote failed`, { ballotAddress, candidateId, error: message })
    throw err
  }
}
