import { useMemo } from 'react'
import { JsonRpcProvider, type ContractRunner } from 'ethers'
import { ADDRESSES } from '@/contracts/addresses'
import logger from '@/logger'

const log = logger.withContext('useContracts')
import {
  getElectionManager,
  getBallotFactory,
  getCandidateRegistry,
  getVoterRegistry,
  getResultAggregator,
  getRoleBasedAccessProxy,
  getAuditTrail,
  getTallyVerifier,
} from '@/contracts/contracts'
import { useWallet } from './useWallet'

// Read-only fallback provider — lazy singleton so we don't create multiple WS/HTTP conns.
let _readOnlyProvider: JsonRpcProvider | null = null
function getReadOnlyProvider(): JsonRpcProvider {
  if (!_readOnlyProvider) {
    _readOnlyProvider = new JsonRpcProvider('http://127.0.0.1:8545')
  }
  return _readOnlyProvider
}

export function useContracts() {
  const { signer, provider } = useWallet()

  // Prefer signer > connected provider > read-only
  const runner: ContractRunner = useMemo(() => {
    if (signer) {
      log.info('Using signer as contract runner')
      return signer
    }
    if (provider) {
      log.info('Using connected provider as contract runner (read-only)')
      return provider
    }
    log.warn('No wallet connected — falling back to read-only JSON-RPC provider')
    return getReadOnlyProvider()
  }, [signer, provider])

  const contracts = useMemo(
    () => ({
      electionManager:      getElectionManager(ADDRESSES.ElectionManager, runner),
      ballotFactory:        getBallotFactory(ADDRESSES.BallotFactory, runner),
      candidateRegistry:    getCandidateRegistry(ADDRESSES.CandidateRegistry, runner),
      voterRegistry:        getVoterRegistry(ADDRESSES.VoterRegistry, runner),
      resultAggregator:     getResultAggregator(ADDRESSES.ResultAggregator, runner),
      roleBasedAccessProxy: getRoleBasedAccessProxy(ADDRESSES.RoleBasedAccessProxy, runner),
      auditTrail:           getAuditTrail(ADDRESSES.AuditTrail, runner),
      tallyVerifier:        getTallyVerifier(ADDRESSES.TallyVerifier, runner),
    }),
    [runner],
  )

  return contracts
}
