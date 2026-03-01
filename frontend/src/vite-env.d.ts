/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NETWORK: 'local' | 'private'
  // local
  readonly VITE_LOCAL_ELECTION_MANAGER: string
  readonly VITE_LOCAL_BALLOT_FACTORY: string
  readonly VITE_LOCAL_CANDIDATE_REGISTRY: string
  readonly VITE_LOCAL_VOTER_REGISTRY: string
  readonly VITE_LOCAL_RESULT_AGGREGATOR: string
  readonly VITE_LOCAL_RBAC_PROXY: string
  readonly VITE_LOCAL_AUDIT_TRAIL: string
  readonly VITE_LOCAL_TALLY_VERIFIER: string
  // private
  readonly VITE_PRIVATE_ELECTION_MANAGER: string
  readonly VITE_PRIVATE_BALLOT_FACTORY: string
  readonly VITE_PRIVATE_CANDIDATE_REGISTRY: string
  readonly VITE_PRIVATE_VOTER_REGISTRY: string
  readonly VITE_PRIVATE_RESULT_AGGREGATOR: string
  readonly VITE_PRIVATE_RBAC_PROXY: string
  readonly VITE_PRIVATE_AUDIT_TRAIL: string
  readonly VITE_PRIVATE_TALLY_VERIFIER: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
