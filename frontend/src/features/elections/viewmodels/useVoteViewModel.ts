// ── useVoteViewModel ────────────────────────────────────────────────────────────
// ViewModel for the voting action on ElectionDetailsPage.
// One instance per page — tracks which candidate is being voted for,
// voter credentials (index / hash / proof), and the full tx lifecycle.
// No JSX, no contract calls — delegates entirely to elections.service.ts.

import { useState, useCallback } from 'react'
import { useWallet } from '@/web3/useWallet'
import { castVote } from '../services/elections.service'
import { generateProof } from '../services/proof.service'
import type { TxState } from '@/types/tx.types'
import { INITIAL_TX_STATE } from '@/types/tx.types'
import logger from '@/logger'

const log = logger.withContext('useVoteViewModel')

// ── ViewModel public shape ─────────────────────────────────────────────────────

export interface VoteViewModel {
  /** Submit a vote for the given candidateId using backend-generated proof */
  vote: (candidateId: number) => Promise<void>
  /** Reset vote states */
  reset: () => void

  /** Proof generation state (separate from tx state) */
  isGeneratingProof: boolean
  pendingProofCandidateId: number | null
  proofError: string | null

  /** Transaction lifecycle state */
  txState: TxState
  /** Which candidateId the in-flight tx is for (null when idle/done) */
  pendingCandidateId: number | null
  /** Which candidateId succeeded on the last confirmed tx */
  successCandidateId: number | null
}

export function useVoteViewModel(electionId: number, ballotAddress: string | null): VoteViewModel {
  const { signer, account } = useWallet()

  const [isGeneratingProof, setIsGeneratingProof] = useState(false)
  const [pendingProofCandidateId, setPendingProofCandidateId] = useState<number | null>(null)
  const [proofError, setProofError] = useState<string | null>(null)
  const [txState, setTxState] = useState<TxState>(INITIAL_TX_STATE)
  const [pendingCandidateId, setPendingCandidateId] = useState<number | null>(null)
  const [successCandidateId, setSuccessCandidateId] = useState<number | null>(null)

  const vote = useCallback(
    async (candidateId: number) => {
      if (isNaN(electionId) || electionId < 0) {
        const msg = `Invalid election id: "${electionId}"`
        log.warn(msg, { candidateId })
        setProofError(msg)
        setTxState({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: msg })
        return
      }

      if (!ballotAddress) {
        const msg = 'No ballot address available — election may not be active yet'
        log.warn(msg, { candidateId })
        setProofError(null)
        setTxState({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: msg })
        return
      }

      if (!signer) {
        const msg = 'Wallet not connected — please connect MetaMask to vote'
        log.warn(msg, { candidateId })
        setProofError(null)
        setTxState({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: msg })
        return
      }

      if (!account) {
        const msg = 'Wallet account is unavailable — reconnect wallet and try again'
        log.warn(msg, { candidateId })
        setProofError(null)
        setTxState({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: msg })
        return
      }

      setProofError(null)
      setIsGeneratingProof(true)
      setPendingProofCandidateId(candidateId)
      setPendingCandidateId(null)
      setTxState(INITIAL_TX_STATE)
      setSuccessCandidateId(null)

      log.info('Generating Merkle proof before vote', { electionId, voterAddress: account, candidateId })

      let proofData: { index: number; voterHash: string; proof: string[] }
      try {
        proofData = await generateProof(electionId, account)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        log.error('Proof generation failed', { candidateId, electionId, voterAddress: account, error: message })
        setProofError(message)
        setTxState({ status: 'error', isPending: false, isSuccess: false, txHash: null, error: null })
        setIsGeneratingProof(false)
        setPendingProofCandidateId(null)
        return
      }

      setIsGeneratingProof(false)
      setPendingProofCandidateId(null)

      log.info('Initiating vote transaction', {
        ballotAddress,
        candidateId,
        index: proofData.index,
        proofLength: proofData.proof.length,
      })

      setTxState({ status: 'pending', isPending: true, isSuccess: false, txHash: null, error: null })
      setPendingCandidateId(candidateId)

      try {
        const receipt = await castVote(
          ballotAddress,
          signer,
          proofData.index,
          proofData.voterHash,
          proofData.proof,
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
    [ballotAddress, signer, electionId, account],
  )

  const reset = useCallback(() => {
    log.info('Vote state reset')
    setIsGeneratingProof(false)
    setPendingProofCandidateId(null)
    setProofError(null)
    setTxState(INITIAL_TX_STATE)
    setPendingCandidateId(null)
    setSuccessCandidateId(null)
  }, [])

  return {
    vote,
    reset,
    isGeneratingProof,
    pendingProofCandidateId,
    proofError,
    txState,
    pendingCandidateId,
    successCandidateId,
  }
}
