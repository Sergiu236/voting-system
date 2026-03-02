import { Contract, type ContractRunner, type InterfaceAbi } from 'ethers'

// ABI imports (Hardhat artifact format — we only need the `.abi` array)
import ElectionManagerArtifact     from '@/abi/ElectionManager.json'
import BallotArtifact               from '@/abi/Ballot.json'
import CandidateRegistryArtifact    from '@/abi/CandidateRegistry.json'
import ResultAggregatorArtifact     from '@/abi/ResultAggregator.json'
import VoterRegistryArtifact        from '@/abi/VoterRegistry.json'

// ── ABI for RoleBasedAccessLogicV1 (used via proxy delegatecall) ───────────
// All calls are sent to the proxy address; the proxy forwards them to the
// logic contract via fallback + delegatecall (EIP-1967 style).
export const RBAC_ABI: InterfaceAbi = [
  'function assignRole(bytes32 role, address account) external',
  'function deleteRole(bytes32 role, address account) external',
  'function hasRole(bytes32 role, address account) external view returns (bool)',
  'function DEFAULT_ADMIN_ROLE() external view returns (bytes32)',
  'function REGISTRAR_ROLE() external view returns (bytes32)',
  'function AUDITOR_ROLE() external view returns (bytes32)',
  'function UPGRADER_ROLE() external view returns (bytes32)',
]

// ── Factory helpers ──────────────────────────────────────────────────────────
// Returns null when the address is missing (undefined / empty string).
// This is the single chokepoint that prevents ethers v6 from receiving an
// empty string and trying to resolve it as an ENS name (UNCONFIGURED_NAME).

function makeFactory(abi: InterfaceAbi) {
  return (address: string | undefined, runner: ContractRunner): Contract | null => {
    if (!address) return null
    return new Contract(address, abi, runner)
  }
}

export const getElectionManager     = makeFactory(ElectionManagerArtifact.abi)
export const getBallot              = makeFactory(BallotArtifact.abi)
export const getCandidateRegistry   = makeFactory(CandidateRegistryArtifact.abi)
export const getResultAggregator    = makeFactory(ResultAggregatorArtifact.abi)
export const getVoterRegistry       = makeFactory(VoterRegistryArtifact.abi)
export const getRbacProxy           = makeFactory(RBAC_ABI)
