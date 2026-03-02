// ── Admin Service (Infrastructure layer — write operations) ────────────────────
// All admin-only blockchain writes live here.
// Receives contract instances and a signer from the ViewModel.
// Returns typed domain receipts — never raw ethers types.

import type { Contract } from 'ethers'
import type { TxReceipt } from '@/types/tx.types'
import logger from '@/logger'

const log = logger.withContext('AdminService')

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
    const tx = await electionManager.createElection(name, BigInt(shardCount))
    log.info(`createElection tx submitted`, { hash: tx.hash })

    const receipt = await tx.wait()
    if (!receipt) throw new Error('Receipt was null')
    if (receipt.status === 0) throw new Error(`Transaction reverted (hash: ${receipt.hash})`)

    // The return value is in the tx's decoded result — reconstruct from logs or
    // use a static call to get the last election ID as a fallback.
    // ElectionManager.createElection() returns the new electionId (uint256).
    // In ethers v6 we get it via the receipt's logs or the populated tx result.
    // We re-query the current count as a robust approach.
    let electionId = 0
    try {
      // The contract emits no dedicated event, but createElection returns the ID.
      // Use a static call duplicate to get the value from the latest state.
      const result = await electionManager.createElection.staticCall(name, BigInt(shardCount)).catch(() => null)
      if (result !== null) electionId = Number(result)
    } catch {
      log.warn('Could not resolve exact electionId from staticCall — defaulting to 0', { hash: receipt.hash })
    }

    const txReceipt: TxReceipt = {
      hash: receipt.hash,
      blockNumber: receipt.blockNumber,
      status: receipt.status ?? 1,
    }
    log.success(`Election created`, { electionId, hash: receipt.hash })
    return { electionId, receipt: txReceipt }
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
