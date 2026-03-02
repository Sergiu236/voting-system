import logger from '@/logger'

const log = logger.withContext('addresses')

export type NetworkName = 'local' | 'private'

export interface ContractAddresses {
  ElectionManager: string | undefined
  CandidateRegistry: string | undefined
  ResultAggregator: string | undefined
  VoterRegistry: string | undefined
  RbacProxy: string | undefined
}

const addressMap: Record<NetworkName, ContractAddresses> = {
  local: {
    ElectionManager:     import.meta.env.VITE_LOCAL_ELECTION_MANAGER     || undefined,
    CandidateRegistry:   import.meta.env.VITE_LOCAL_CANDIDATE_REGISTRY    || undefined,
    ResultAggregator:    import.meta.env.VITE_LOCAL_RESULT_AGGREGATOR     || undefined,
    VoterRegistry:       import.meta.env.VITE_LOCAL_VOTER_REGISTRY        || undefined,
    RbacProxy:           import.meta.env.VITE_LOCAL_RBAC_PROXY             || undefined,
  },
  private: {
    ElectionManager:     import.meta.env.VITE_PRIVATE_ELECTION_MANAGER     || undefined,
    CandidateRegistry:   import.meta.env.VITE_PRIVATE_CANDIDATE_REGISTRY    || undefined,
    ResultAggregator:    import.meta.env.VITE_PRIVATE_RESULT_AGGREGATOR     || undefined,
    VoterRegistry:       import.meta.env.VITE_PRIVATE_VOTER_REGISTRY        || undefined,
    RbacProxy:           import.meta.env.VITE_PRIVATE_RBAC_PROXY            || undefined,
  },
}

const network: NetworkName =
  (import.meta.env.VITE_NETWORK as NetworkName | undefined) ?? 'local'

if (!addressMap[network]) {
  throw new Error(
    `Unknown VITE_NETWORK "${network}". Valid options: ${Object.keys(addressMap).join(', ')}`
  )
}

export const ADDRESSES: ContractAddresses = addressMap[network]

log.info(`Active network: ${network}`)

// Warn about any contracts whose address was not provided
const missing = (Object.entries(ADDRESSES) as [string, string | undefined][])
  .filter(([, addr]) => !addr)
  .map(([name]) => name)

if (missing.length > 0) {
  log.warn('Missing contract addresses — check your .env file', { missing })
} else {
  log.success('All contract addresses resolved', ADDRESSES)
}
