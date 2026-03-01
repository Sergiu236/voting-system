import logger from '@/logger'

const log = logger.withContext('addresses')

export type NetworkName = 'local' | 'private'

export interface ContractAddresses {
  ElectionManager: string
  BallotFactory: string
  CandidateRegistry: string
  VoterRegistry: string
  ResultAggregator: string
  RoleBasedAccessProxy: string
  AuditTrail: string
  TallyVerifier: string
}

const addressMap: Record<NetworkName, ContractAddresses> = {
  local: {
    ElectionManager:     import.meta.env.VITE_LOCAL_ELECTION_MANAGER     ?? '',
    BallotFactory:       import.meta.env.VITE_LOCAL_BALLOT_FACTORY        ?? '',
    CandidateRegistry:   import.meta.env.VITE_LOCAL_CANDIDATE_REGISTRY    ?? '',
    VoterRegistry:       import.meta.env.VITE_LOCAL_VOTER_REGISTRY        ?? '',
    ResultAggregator:    import.meta.env.VITE_LOCAL_RESULT_AGGREGATOR     ?? '',
    RoleBasedAccessProxy:import.meta.env.VITE_LOCAL_RBAC_PROXY            ?? '',
    AuditTrail:          import.meta.env.VITE_LOCAL_AUDIT_TRAIL           ?? '',
    TallyVerifier:       import.meta.env.VITE_LOCAL_TALLY_VERIFIER        ?? '',
  },
  private: {
    ElectionManager:     import.meta.env.VITE_PRIVATE_ELECTION_MANAGER     ?? '',
    BallotFactory:       import.meta.env.VITE_PRIVATE_BALLOT_FACTORY        ?? '',
    CandidateRegistry:   import.meta.env.VITE_PRIVATE_CANDIDATE_REGISTRY    ?? '',
    VoterRegistry:       import.meta.env.VITE_PRIVATE_VOTER_REGISTRY        ?? '',
    ResultAggregator:    import.meta.env.VITE_PRIVATE_RESULT_AGGREGATOR     ?? '',
    RoleBasedAccessProxy:import.meta.env.VITE_PRIVATE_RBAC_PROXY            ?? '',
    AuditTrail:          import.meta.env.VITE_PRIVATE_AUDIT_TRAIL           ?? '',
    TallyVerifier:       import.meta.env.VITE_PRIVATE_TALLY_VERIFIER        ?? '',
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
const missing = (Object.entries(ADDRESSES) as [string, string][])
  .filter(([, addr]) => !addr)
  .map(([name]) => name)

if (missing.length > 0) {
  log.warn('Missing contract addresses — check your .env file', { missing })
} else {
  log.success('All contract addresses resolved', ADDRESSES)
}
