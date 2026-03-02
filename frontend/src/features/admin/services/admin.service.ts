// ── Admin Service (Infrastructure layer — write operations) ────────────────────
// All admin-only blockchain writes live here.
// Receives contract instances and a signer from the ViewModel.
// Returns typed domain receipts — never raw ethers types.

import type { Contract } from 'ethers'
import type { TxReceipt } from '@/types/tx.types'
import logger from '@/logger'

const log = logger.withContext('AdminService')

const BACKEND_BASE_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:4000'

export interface StoredElection {
  id: number
  name: string
}

export interface BackendMerkleRootResponse {
  electionId: number
  totalVoters: number
  merkleRoot: string
}

export interface CandidateViewItem {
  candidateId: number
  party: string
  names: string[]
}

// ── Create election ────────────────────────────────────────────────────────────

/**
 * Deploy a new election on-chain.
 * @returns The new election ID assigned by the contract.
 */
export async function createElection(
  electionManager: Contract,
  name: string,
  shardCount: number,
): Promise<{ electionId: number; receipt: TxReceipt }> {
  log.info(`Creating election`, { name, shardCount })
  try {
    const predictedElectionIdRaw = await electionManager.createElection.staticCall(name, BigInt(shardCount))
    const predictedElectionId = Number(predictedElectionIdRaw)

    const tx = await electionManager.createElection(name, BigInt(shardCount))
    log.info(`createElection tx submitted`, { hash: tx.hash })

    const receipt = await tx.wait()
    if (!receipt) throw new Error('Receipt was null')
    if (receipt.status === 0) throw new Error(`Transaction reverted (hash: ${receipt.hash})`)

    const txReceipt: TxReceipt = {
      hash: receipt.hash,
      blockNumber: receipt.blockNumber,
      status: receipt.status ?? 1,
    }
    log.success(`Election created`, { electionId: predictedElectionId, hash: receipt.hash })
    return { electionId: predictedElectionId, receipt: txReceipt }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    log.error(`createElection failed`, { name, error: message })
    throw err
  }
}

// ── Start election ─────────────────────────────────────────────────────────────

/**
 * Transition an election from Created → Active.
 */
export async function startElection(
  electionManager: Contract,
  electionId: number,
): Promise<TxReceipt> {
  log.info(`Starting election`, { electionId })
  try {
    const tx = await electionManager.startElection(BigInt(electionId))
    log.info(`startElection tx submitted`, { hash: tx.hash, electionId })

    const receipt = await tx.wait()
    if (!receipt) throw new Error('Receipt was null')
    if (receipt.status === 0) throw new Error(`Transaction reverted (hash: ${receipt.hash})`)

    const result: TxReceipt = {
      hash: receipt.hash,
      blockNumber: receipt.blockNumber,
      status: receipt.status ?? 1,
    }
    log.success(`Election started`, { electionId, hash: receipt.hash })
    return result
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    log.error(`startElection failed`, { electionId, error: message })
    throw err
  }
}

// ── Finalize election ──────────────────────────────────────────────────────────

/**
 * Finalize an election with a ZK proof.
 * @param proof        - Proof bytes as a hex string (e.g. "0x...")
 * @param publicInputs - Public inputs bytes as a hex string (e.g. "0x...")
 */
export async function finalizeElection(
  electionManager: Contract,
  electionId: number,
  proof: string,
  publicInputs: string,
): Promise<TxReceipt> {
  log.info(`Finalizing election`, { electionId })
  try {
    const tx = await electionManager.finalizeElection(
      BigInt(electionId),
      proof,
      publicInputs,
    )
    log.info(`finalizeElection tx submitted`, { hash: tx.hash, electionId })

    const receipt = await tx.wait()
    if (!receipt) throw new Error('Receipt was null')
    if (receipt.status === 0) throw new Error(`Transaction reverted (hash: ${receipt.hash})`)

    const result: TxReceipt = {
      hash: receipt.hash,
      blockNumber: receipt.blockNumber,
      status: receipt.status ?? 1,
    }
    log.success(`Election finalized`, { electionId, hash: receipt.hash })
    return result
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    log.error(`finalizeElection failed`, { electionId, error: message })
    throw err
  }
}

export async function fetchMerkleRootFromBackend(electionId: number): Promise<BackendMerkleRootResponse> {
  const endpoint = `${BACKEND_BASE_URL}/merkle-root/${electionId}`
  const response = await fetch(endpoint)
  const responseBody = (await response.json().catch(() => null)) as
    | { message?: string; details?: unknown }
    | BackendMerkleRootResponse
    | null

  if (!response.ok) {
    const message =
      responseBody && 'message' in responseBody && typeof responseBody.message === 'string'
        ? responseBody.message
        : `Merkle root fetch failed (${response.status})`
    throw new Error(message)
  }

  const result = responseBody as BackendMerkleRootResponse
  if (typeof result?.electionId !== 'number' || typeof result?.merkleRoot !== 'string') {
    throw new Error('Invalid Merkle root response from backend')
  }

  return result
}

export async function snapshotVoters(
  voterRegistry: Contract,
  electionId: number,
  merkleRoot: string,
): Promise<TxReceipt> {
  const tx = await voterRegistry.snapshot(BigInt(electionId), merkleRoot)
  const receipt = await tx.wait()

  if (!receipt) throw new Error('Receipt was null')
  if (receipt.status === 0) throw new Error(`Transaction reverted (hash: ${receipt.hash})`)

  return {
    hash: receipt.hash,
    blockNumber: receipt.blockNumber,
    status: receipt.status ?? 1,
  }
}

export async function getSnapshotMerkleRoot(voterRegistry: Contract, electionId: number): Promise<string> {
  return await voterRegistry.getSnapshot(BigInt(electionId)) as string
}

export async function getCandidatesByElection(
  candidateRegistry: Contract,
  electionId: number,
): Promise<CandidateViewItem[]> {
  const candidateIds = (await candidateRegistry.getCandidates(BigInt(electionId))) as bigint[]

  const result = await Promise.all(
    candidateIds.map(async (candidateIdRaw) => {
      const candidateId = Number(candidateIdRaw)
      const [party, names] = await Promise.all([
        candidateRegistry.getParty(BigInt(electionId), BigInt(candidateId)),
        candidateRegistry.getCandidateNames(BigInt(electionId), BigInt(candidateId)),
      ])

      return {
        candidateId,
        party: String(party),
        names: Array.isArray(names) ? names.map(String) : [],
      }
    }),
  )

  return result
}
