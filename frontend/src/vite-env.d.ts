/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NETWORK: 'local' | 'private'
  readonly VITE_BACKEND_URL: string
  readonly VITE_EXPECTED_CHAIN_ID: string
  // local
  readonly VITE_LOCAL_ELECTION_MANAGER: string
  readonly VITE_LOCAL_CANDIDATE_REGISTRY: string
  readonly VITE_LOCAL_RESULT_AGGREGATOR: string
  // private
  readonly VITE_PRIVATE_ELECTION_MANAGER: string
  readonly VITE_PRIVATE_CANDIDATE_REGISTRY: string
  readonly VITE_PRIVATE_RESULT_AGGREGATOR: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
