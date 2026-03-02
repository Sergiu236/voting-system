// ── useAdminViewModel ──────────────────────────────────────────────────────────
// ViewModel for AdminPage.
// Orchestrates all admin write operations: createElection, startElection,
// finalizeElection. Each action has its own isolated TxState so the UI can
// track all three independently.
// No JSX, no contract calls — delegates to admin.service.ts.

import { useState, useCallback } from 'react'
import { useContracts } from '@/web3/useContracts'
import { useWallet } from '@/web3/useWallet'
import {
  createElection as svcCreateElection,
  startElection as svcStartElection,
  finalizeElection as svcFinalizeElection,
} from '../services/admin.service'
import type { TxState } from '@/types/tx.types'
import { INITIAL_TX_STATE } from '@/types/tx.types'
import logger from '@/logger'

const log = logger.withContext('useAdminViewModel')

// ── Form input shapes ──────────────────────────────────────────────────────────

export interface CreateElectionForm {
  name: string
  shardCount: string
}

export interface StartElectionForm {
  electionId: string
}

export interface FinalizeElectionForm {
  electionId: string
  proof: string
  publicInputs: string
}

// ── ViewModel public shape ─────────────────────────────────────────────────────

export interface AdminViewModel {
  isWalletConnected: boolean

  // ── Create Election ──────────────────────────────────────────────────────────
  createForm: CreateElectionForm
  setCreateForm: (form: Partial<CreateElectionForm>) => void
  submitCreate: () => Promise<void>
  createTx: TxState
  /** Election ID returned by the last successful create */
  createdElectionId: number | null
  resetCreate: () => void

  // ── Start Election ───────────────────────────────────────────────────────────
  startForm: StartElectionForm
  setStartForm: (form: Partial<StartElectionForm>) => void
  submitStart: () => Promise<void>
  startTx: TxState
  resetStart: () => void

  // ── Finalize Election ────────────────────────────────────────────────────────
  finalizeForm: FinalizeElectionForm
  setFinalizeForm: (form: Partial<FinalizeElectionForm>) => void
  submitFinalize: () => Promise<void>
  finalizeTx: TxState
  resetFinalize: () => void
}

// ── Hook implementation ────────────────────────────────────────────────────────

export function useAdminViewModel(): AdminViewModel {
  const { electionManager } = useContracts()
  const { signer, account } = useWallet()

  // ── Create Election state ────────────────────────────────────────────────────
  const [createForm, setCreateFormState] = useState<CreateElectionForm>({ name: '', shardCount: '1' })
  const [createTx, setCreateTx] = useState<TxState>(INITIAL_TX_STATE)
  const [createdElectionId, setCreatedElectionId] = useState<number | null>(null)

  // ── Start Election state ─────────────────────────────────────────────────────
  const [startForm, setStartFormState] = useState<StartElectionForm>({ electionId: '' })
  const [startTx, setStartTx] = useState<TxState>(INITIAL_TX_STATE)

  // ── Finalize Election state ──────────────────────────────────────────────────
  const [finalizeForm, setFinalizeFormState] = useState<FinalizeElectionForm>({
    electionId: '',
    proof: '0x',
    publicInputs: '0x',
  })
  const [finalizeTx, setFinalizeTx] = useState<TxState>(INITIAL_TX_STATE)

  // ── Guard: must have signer ──────────────────────────────────────────────────
  function requireSigner(label: string): boolean {
    if (!signer) {
      const msg = 'Wallet not connected — please connect MetaMask'
      log.warn(`${label}: ${msg}`)
      return false
    }
    return true
  }

  // ── setForm helpers ──────────────────────────────────────────────────────────
  const setCreateForm = useCallback((patch: Partial<CreateElectionForm>) => {
    setCreateFormState((prev) => ({ ...prev, ...patch }))
  }, [])

  const setStartForm = useCallback((patch: Partial<StartElectionForm>) => {
    setStartFormState((prev) => ({ ...prev, ...patch }))
  }, [])

  const setFinalizeForm = useCallback((patch: Partial<FinalizeElectionForm>) => {
    setFinalizeFormState((prev) => ({ ...prev, ...patch }))
  }, [])

  // ── submitCreate ─────────────────────────────────────────────────────────────
  const submitCreate = useCallback(async () => {
    if (!requireSigner('submitCreate')) {
      setCreateTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Wallet not connected' })
      return
    }
    if (!createForm.name.trim()) {
      setCreateTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Election name is required' })
      return
    }
    const shards = parseInt(createForm.shardCount, 10)
    if (isNaN(shards) || shards < 1) {
      setCreateTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Shard count must be ≥ 1' })
      return
    }

    log.info('submitCreate triggered', { name: createForm.name, shardCount: shards })
    setCreateTx({ status: 'pending', isPending: true, isSuccess: false, txHash: null, error: null })
    setCreatedElectionId(null)

    try {
      // Use electionManager with signer attached via useContracts (signer-preferred runner)
      const { electionId, receipt } = await svcCreateElection(electionManager, createForm.name.trim(), shards)
      setCreatedElectionId(electionId)
      setCreateTx({ status: 'success', isPending: false, isSuccess: true, txHash: receipt.hash, error: null })
      log.success('Election created via VM', { electionId, hash: receipt.hash })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      log.error('submitCreate failed', { error: message })
      setCreateTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: message })
    }
  }, [electionManager, createForm, signer]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── submitStart ──────────────────────────────────────────────────────────────
  const submitStart = useCallback(async () => {
    if (!requireSigner('submitStart')) {
      setStartTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Wallet not connected' })
      return
    }
    const id = parseInt(startForm.electionId, 10)
    if (isNaN(id) || id < 0) {
      setStartTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Invalid election ID' })
      return
    }

    log.info('submitStart triggered', { electionId: id })
    setStartTx({ status: 'pending', isPending: true, isSuccess: false, txHash: null, error: null })

    try {
      const receipt = await svcStartElection(electionManager, id)
      setStartTx({ status: 'success', isPending: false, isSuccess: true, txHash: receipt.hash, error: null })
      log.success('Election started via VM', { electionId: id, hash: receipt.hash })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      log.error('submitStart failed', { error: message })
      setStartTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: message })
    }
  }, [electionManager, startForm, signer]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── submitFinalize ────────────────────────────────────────────────────────────
  const submitFinalize = useCallback(async () => {
    if (!requireSigner('submitFinalize')) {
      setFinalizeTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Wallet not connected' })
      return
    }
    const id = parseInt(finalizeForm.electionId, 10)
    if (isNaN(id) || id < 0) {
      setFinalizeTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Invalid election ID' })
      return
    }

    log.info('submitFinalize triggered', { electionId: id })
    setFinalizeTx({ status: 'pending', isPending: true, isSuccess: false, txHash: null, error: null })

    try {
      const receipt = await svcFinalizeElection(
        electionManager,
        id,
        finalizeForm.proof || '0x',
        finalizeForm.publicInputs || '0x',
      )
      setFinalizeTx({ status: 'success', isPending: false, isSuccess: true, txHash: receipt.hash, error: null })
      log.success('Election finalized via VM', { electionId: id, hash: receipt.hash })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      log.error('submitFinalize failed', { error: message })
      setFinalizeTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: message })
    }
  }, [electionManager, finalizeForm, signer]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── reset helpers ─────────────────────────────────────────────────────────────
  const resetCreate = useCallback(() => {
    setCreateTx(INITIAL_TX_STATE)
    setCreatedElectionId(null)
  }, [])
  const resetStart = useCallback(() => setStartTx(INITIAL_TX_STATE), [])
  const resetFinalize = useCallback(() => setFinalizeTx(INITIAL_TX_STATE), [])

  return {
    isWalletConnected: !!account,
    createForm, setCreateForm, submitCreate, createTx, createdElectionId, resetCreate,
    startForm, setStartForm, submitStart, startTx, resetStart,
    finalizeForm, setFinalizeForm, submitFinalize, finalizeTx, resetFinalize,
  }
}
