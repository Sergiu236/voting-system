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
  type CandidateViewItem,
  type StoredElection,
  createElection as svcCreateElection,
  fetchMerkleRootFromBackend,
  fetchCandidatesFromBackend,
  registerCandidatesOnChain,
  getCandidatesByElection,
  getSnapshotMerkleRoot,
  startElection as svcStartElection,
  finalizeElection as svcFinalizeElection,
  snapshotVoters,
  assignRole as svcAssignRole,
  deleteRole as svcDeleteRole,
  RBAC_ROLES,
} from '../services/admin.service'
import type { TxState } from '@/types/tx.types'
import { INITIAL_TX_STATE } from '@/types/tx.types'
import logger from '@/logger'

const log = logger.withContext('useAdminViewModel')
const ELECTION_STORAGE_KEY = 'admin.elections'

function readStoredElections(): StoredElection[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(ELECTION_STORAGE_KEY)
    if (!raw) return []

    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter((item): item is StoredElection => {
        return (
          typeof item === 'object' &&
          item !== null &&
          typeof (item as { id?: unknown }).id === 'number' &&
          typeof (item as { name?: unknown }).name === 'string'
        )
      })
      .sort((a, b) => a.id - b.id)
  } catch {
    return []
  }
}

function writeStoredElections(elections: StoredElection[]) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(ELECTION_STORAGE_KEY, JSON.stringify(elections))
}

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

export interface RoleAssignmentForm {
  address: string
  role: string
  action: 'grant' | 'revoke'
}

// ── ViewModel public shape ─────────────────────────────────────────────────────

export interface AdminViewModel {
  isWalletConnected: boolean
  storedElections: StoredElection[]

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

  selectedElectionForRoot: string
  setSelectedElectionForRoot: (value: string) => void
  backendMerkleRoot: string | null
  backendRootVoterCount: number
  backendRootError: string | null
  loadMerkleRoot: () => Promise<void>

  snapshotTx: TxState
  submitSnapshot: () => Promise<void>
  resetSnapshot: () => void

  selectedElectionForSnapshotView: string
  setSelectedElectionForSnapshotView: (value: string) => void
  onChainSnapshotRoot: string | null
  onChainSnapshotError: string | null
  loadOnChainSnapshot: () => Promise<void>

  selectedElectionForCandidates: string
  setSelectedElectionForCandidates: (value: string) => void
  candidateViewOpen: boolean
  candidateItems: CandidateViewItem[]
  candidateViewError: string | null
  loadCandidates: () => Promise<void>
  closeCandidateView: () => void

  // ── Register Candidates ──────────────────────────────────────────────────────
  selectedElectionForRegisterCandidates: string
  setSelectedElectionForRegisterCandidates: (value: string) => void
  backendCandidatesPreview: CandidateViewItem[]
  backendCandidatesPreviewError: string | null
  loadBackendCandidatesPreview: () => Promise<void>
  registerCandidatesTx: TxState
  submitRegisterCandidates: () => Promise<void>
  resetRegisterCandidates: () => void

  // ── Role Management ──────────────────────────────────────────────────────────
  roleAssignmentForm: RoleAssignmentForm
  setRoleAssignmentForm: (form: Partial<RoleAssignmentForm>) => void
  submitRoleAssignment: () => Promise<void>
  roleAssignmentTx: TxState
  resetRoleAssignment: () => void
  availableRoles: string[]
}

// ── Hook implementation ────────────────────────────────────────────────────────

export function useAdminViewModel(): AdminViewModel {
  const { electionManager, voterRegistry, candidateRegistry, rbacProxy } = useContracts()
  const { signer, account } = useWallet()
  const [storedElections, setStoredElections] = useState<StoredElection[]>(() => readStoredElections())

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

  const [selectedElectionForRoot, setSelectedElectionForRoot] = useState<string>('')
  const [backendMerkleRoot, setBackendMerkleRoot] = useState<string | null>(null)
  const [backendRootVoterCount, setBackendRootVoterCount] = useState<number>(0)
  const [backendRootError, setBackendRootError] = useState<string | null>(null)
  const [snapshotTx, setSnapshotTx] = useState<TxState>(INITIAL_TX_STATE)

  const [selectedElectionForSnapshotView, setSelectedElectionForSnapshotView] = useState<string>('')
  const [onChainSnapshotRoot, setOnChainSnapshotRoot] = useState<string | null>(null)
  const [onChainSnapshotError, setOnChainSnapshotError] = useState<string | null>(null)

  const [selectedElectionForCandidates, setSelectedElectionForCandidates] = useState<string>('')
  const [candidateItems, setCandidateItems] = useState<CandidateViewItem[]>([])
  const [candidateViewError, setCandidateViewError] = useState<string | null>(null)
  const [candidateViewOpen, setCandidateViewOpen] = useState(false)

  // ── Register Candidates state ────────────────────────────────────────────────
  const [selectedElectionForRegisterCandidates, setSelectedElectionForRegisterCandidates] = useState<string>('')
  const [backendCandidatesPreview, setBackendCandidatesPreview] = useState<CandidateViewItem[]>([])
  const [backendCandidatesPreviewError, setBackendCandidatesPreviewError] = useState<string | null>(null)
  const [registerCandidatesTx, setRegisterCandidatesTx] = useState<TxState>(INITIAL_TX_STATE)

  // ── Role assignment state ────────────────────────────────────────────────────────────
  const [roleAssignmentForm, setRoleAssignmentFormState] = useState<RoleAssignmentForm>({
    address: '',
    role: Object.keys(RBAC_ROLES)[0],
    action: 'grant',
  })
  const [roleAssignmentTx, setRoleAssignmentTx] = useState<TxState>(INITIAL_TX_STATE)

  // ── Guard: must have signer ──────────────────────────────────────────────────
  function requireSigner(label: string): boolean {
    if (!signer) {
      const msg = 'Wallet not connected — please connect MetaMask'
      log.warn(`${label}: ${msg}`)
      return false
    }
    return true
  }

  // ── Guard: contract must be available (address present in .env) ───────────────
  // Type predicate: narrows `T | null` → `T` so TypeScript is happy downstream.
  function requireContract<T>(contract: T | null, name: string, label: string): contract is T {
    if (!contract) {
      log.error(`${label}: "${name}" contract unavailable — add its address to .env`)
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

  const setRoleAssignmentForm = useCallback((patch: Partial<RoleAssignmentForm>) => {
    setRoleAssignmentFormState((prev) => ({ ...prev, ...patch }))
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

    if (!requireContract(electionManager, 'ElectionManager', 'submitCreate')) {
      setCreateTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'ElectionManager contract not available — check .env' })
      return
    }

    log.info('submitCreate triggered', { name: createForm.name, shardCount: shards })
    setCreateTx({ status: 'pending', isPending: true, isSuccess: false, txHash: null, error: null })
    setCreatedElectionId(null)

    try {
      // Use electionManager with signer attached via useContracts (signer-preferred runner)
      const { electionId, receipt } = await svcCreateElection(electionManager, createForm.name.trim(), shards)
      setCreatedElectionId(electionId)
      setStoredElections((prev) => {
        const next = [...prev]
        const existingIndex = next.findIndex((entry) => entry.id === electionId)

        if (existingIndex >= 0) {
          next[existingIndex] = { id: electionId, name: createForm.name.trim() }
        } else {
          next.push({ id: electionId, name: createForm.name.trim() })
        }

        next.sort((a, b) => a.id - b.id)
        writeStoredElections(next)
        return next
      })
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

    if (!requireContract(electionManager, 'ElectionManager', 'submitStart')) {
      setStartTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'ElectionManager contract not available — check .env' })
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

    if (!requireContract(electionManager, 'ElectionManager', 'submitFinalize')) {
      setFinalizeTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'ElectionManager contract not available — check .env' })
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

  const loadMerkleRoot = useCallback(async () => {
    const electionId = parseInt(selectedElectionForRoot, 10)
    if (isNaN(electionId) || electionId < 0) {
      setBackendRootError('Select a valid election')
      return
    }

    setBackendRootError(null)
    try {
      const response = await fetchMerkleRootFromBackend(electionId)
      setBackendMerkleRoot(response.merkleRoot)
      setBackendRootVoterCount(response.totalVoters)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      setBackendMerkleRoot(null)
      setBackendRootVoterCount(0)
      setBackendRootError(message)
    }
  }, [selectedElectionForRoot])

  const submitSnapshot = useCallback(async () => {
    if (!requireSigner('submitSnapshot')) {
      setSnapshotTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Wallet not connected' })
      return
    }

    const electionId = parseInt(selectedElectionForRoot, 10)
    if (isNaN(electionId) || electionId < 0 || !backendMerkleRoot) {
      setSnapshotTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Load a valid Merkle root first' })
      return
    }

    if (!requireContract(voterRegistry, 'VoterRegistry', 'submitSnapshot')) {
      setSnapshotTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'VoterRegistry contract not available — check .env' })
      return
    }

    setSnapshotTx({ status: 'pending', isPending: true, isSuccess: false, txHash: null, error: null })
    try {
      const receipt = await snapshotVoters(voterRegistry, electionId, backendMerkleRoot)
      setSnapshotTx({ status: 'success', isPending: false, isSuccess: true, txHash: receipt.hash, error: null })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      setSnapshotTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: message })
    }
  }, [voterRegistry, selectedElectionForRoot, backendMerkleRoot, signer]) // eslint-disable-line react-hooks/exhaustive-deps

  const loadOnChainSnapshot = useCallback(async () => {
    const electionId = parseInt(selectedElectionForSnapshotView, 10)
    if (isNaN(electionId) || electionId < 0) {
      setOnChainSnapshotError('Select a valid election')
      return
    }

    setOnChainSnapshotError(null)
    if (!requireContract(voterRegistry, 'VoterRegistry', 'loadOnChainSnapshot')) {
      setOnChainSnapshotError('VoterRegistry contract not available — check .env')
      return
    }
    try {
      const root = await getSnapshotMerkleRoot(voterRegistry, electionId)
      setOnChainSnapshotRoot(root)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      setOnChainSnapshotRoot(null)
      setOnChainSnapshotError(message)
    }
  }, [selectedElectionForSnapshotView, voterRegistry])

  const loadCandidates = useCallback(async () => {
    const electionId = parseInt(selectedElectionForCandidates, 10)
    if (isNaN(electionId) || electionId < 0) {
      setCandidateViewError('Select a valid election')
      setCandidateViewOpen(true)
      return
    }

    setCandidateViewError(null)
    setCandidateItems([])
    setCandidateViewOpen(true)

    if (!requireContract(candidateRegistry, 'CandidateRegistry', 'loadCandidates')) {
      setCandidateViewError('CandidateRegistry contract not available — check .env')
      return
    }
    try {
      const candidates = await getCandidatesByElection(candidateRegistry, electionId)
      setCandidateItems(candidates)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      setCandidateViewError(message)
      setCandidateItems([])
    }
  }, [selectedElectionForCandidates, candidateRegistry])

  const closeCandidateView = useCallback(() => {
    setCandidateViewOpen(false)
  }, [])

  // ── loadBackendCandidatesPreview ──────────────────────────────────────────────
  const loadBackendCandidatesPreview = useCallback(async () => {
    const electionId = parseInt(selectedElectionForRegisterCandidates, 10)
    if (isNaN(electionId) || electionId < 0) {
      setBackendCandidatesPreviewError('Select a valid election')
      return
    }
    setBackendCandidatesPreviewError(null)
    setBackendCandidatesPreview([])
    try {
      const response = await fetchCandidatesFromBackend(electionId)
      setBackendCandidatesPreview(response.candidates)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      setBackendCandidatesPreviewError(message)
    }
  }, [selectedElectionForRegisterCandidates])

  // ── submitRegisterCandidates ──────────────────────────────────────────────────
  const submitRegisterCandidates = useCallback(async () => {
    if (!requireSigner('submitRegisterCandidates')) {
      setRegisterCandidatesTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Wallet not connected' })
      return
    }
    const electionId = parseInt(selectedElectionForRegisterCandidates, 10)
    if (isNaN(electionId) || electionId < 0) {
      setRegisterCandidatesTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Select a valid election' })
      return
    }
    if (backendCandidatesPreview.length === 0) {
      setRegisterCandidatesTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Load candidates from backend first' })
      return
    }
    if (!requireContract(candidateRegistry, 'CandidateRegistry', 'submitRegisterCandidates')) {
      setRegisterCandidatesTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'CandidateRegistry contract not available — check .env' })
      return
    }
    setRegisterCandidatesTx({ status: 'pending', isPending: true, isSuccess: false, txHash: null, error: null })
    try {
      const receipt = await registerCandidatesOnChain(candidateRegistry, electionId, backendCandidatesPreview)
      setRegisterCandidatesTx({ status: 'success', isPending: false, isSuccess: true, txHash: receipt.hash, error: null })
      log.success('Candidates registered via VM', { electionId, hash: receipt.hash })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      log.error('submitRegisterCandidates failed', { error: message })
      setRegisterCandidatesTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: message })
    }
  }, [candidateRegistry, selectedElectionForRegisterCandidates, backendCandidatesPreview, signer]) // eslint-disable-line react-hooks/exhaustive-deps

  const resetRegisterCandidates = useCallback(() => setRegisterCandidatesTx(INITIAL_TX_STATE), [])

  const resetSnapshot = useCallback(() => {
    setSnapshotTx(INITIAL_TX_STATE)
  }, [])

  // ── submitRoleAssignment ───────────────────────────────────────────────────────────
  const submitRoleAssignment = useCallback(async () => {
    if (!requireSigner('submitRoleAssignment')) {
      setRoleAssignmentTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Wallet not connected' })
      return
    }
    if (!roleAssignmentForm.address.trim()) {
      setRoleAssignmentTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Address is required' })
      return
    }
    if (!roleAssignmentForm.role) {
      setRoleAssignmentTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'Role is required' })
      return
    }
    if (!requireContract(rbacProxy, 'RbacProxy', 'submitRoleAssignment')) {
      setRoleAssignmentTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: 'RbacProxy contract not available — add VITE_LOCAL_RBAC_PROXY to .env' })
      return
    }

    const roleBytes32 = RBAC_ROLES[roleAssignmentForm.role]
    setRoleAssignmentTx({ status: 'pending', isPending: true, isSuccess: false, txHash: null, error: null })

    try {
      const receipt = roleAssignmentForm.action === 'grant'
        ? await svcAssignRole(rbacProxy, roleBytes32, roleAssignmentForm.address.trim())
        : await svcDeleteRole(rbacProxy, roleBytes32, roleAssignmentForm.address.trim())
      setRoleAssignmentTx({ status: 'success', isPending: false, isSuccess: true, txHash: receipt.hash, error: null })
      log.success('Role assignment complete', { action: roleAssignmentForm.action, role: roleAssignmentForm.role })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      log.error('submitRoleAssignment failed', { error: message })
      setRoleAssignmentTx({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: message })
    }
  }, [rbacProxy, roleAssignmentForm, signer]) // eslint-disable-line react-hooks/exhaustive-deps

  const resetRoleAssignment = useCallback(() => setRoleAssignmentTx(INITIAL_TX_STATE), [])

  return {
    isWalletConnected: !!account,
    storedElections,
    createForm, setCreateForm, submitCreate, createTx, createdElectionId, resetCreate,
    startForm, setStartForm, submitStart, startTx, resetStart,
    finalizeForm, setFinalizeForm, submitFinalize, finalizeTx, resetFinalize,
    selectedElectionForRoot,
    setSelectedElectionForRoot,
    backendMerkleRoot,
    backendRootVoterCount,
    backendRootError,
    loadMerkleRoot,
    snapshotTx,
    submitSnapshot,
    resetSnapshot,
    selectedElectionForSnapshotView,
    setSelectedElectionForSnapshotView,
    onChainSnapshotRoot,
    onChainSnapshotError,
    loadOnChainSnapshot,
    selectedElectionForCandidates,
    setSelectedElectionForCandidates,
    candidateViewOpen,
    candidateItems,
    candidateViewError,
    loadCandidates,
    closeCandidateView,
    selectedElectionForRegisterCandidates,
    setSelectedElectionForRegisterCandidates,
    backendCandidatesPreview,
    backendCandidatesPreviewError,
    loadBackendCandidatesPreview,
    registerCandidatesTx,
    submitRegisterCandidates,
    resetRegisterCandidates,
    roleAssignmentForm,
    setRoleAssignmentForm,
    submitRoleAssignment,
    roleAssignmentTx,
    resetRoleAssignment,
    availableRoles: Object.keys(RBAC_ROLES),
  }
}
