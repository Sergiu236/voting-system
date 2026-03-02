import { useMemo } from 'react'
import { JsonRpcProvider, type ContractRunner, type Provider } from 'ethers'
import { ADDRESSES } from '@/contracts/addresses'
import logger from '@/logger'

const log = logger.withContext('useContracts')
import {
  getElectionManager,
  getCandidateRegistry,
  getResultAggregator,
  getVoterRegistry,
  getRbacProxy,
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

  const eventProvider: Provider = useMemo(() => {
    if (provider) {
      return provider
    }

    if (signer?.provider) {
      return signer.provider
    }

    return getReadOnlyProvider()
  }, [provider, signer])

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
    () => {
      const built = {
        electionManager:   getElectionManager(ADDRESSES.ElectionManager, runner),
        candidateRegistry: getCandidateRegistry(ADDRESSES.CandidateRegistry, runner),
        resultAggregator:  getResultAggregator(ADDRESSES.ResultAggregator, runner),
        voterRegistry:     getVoterRegistry(ADDRESSES.VoterRegistry, runner),
        rbacProxy:         getRbacProxy(ADDRESSES.RbacProxy, runner),
      }

      // Surface any contracts that could not be instantiated due to missing addresses.
      const nulled = (Object.entries(built) as [string, unknown][])
        .filter(([, v]) => v === null)
        .map(([k]) => k)
      if (nulled.length > 0) {
        log.warn('Some contracts are unavailable — address missing in .env', { nulled })
      }

      return built
    },
    [runner],
  )

  return {
    ...contracts,
    eventProvider,
  }
}
