import { Contract, type ContractRunner, type InterfaceAbi } from 'ethers'

import ElectionManagerArtifact     from '@/abi/ElectionManager.json'
import BallotArtifact               from '@/abi/Ballot.json'
import CandidateRegistryArtifact    from '@/abi/CandidateRegistry.json'
import ResultAggregatorArtifact     from '@/abi/ResultAggregator.json'
import VoterRegistryArtifact        from '@/abi/VoterRegistry.json'


export const RBAC_ABI: InterfaceAbi = [
  'function assignRole(bytes32 role, address account) external',
  'function deleteRole(bytes32 role, address account) external',
  'function hasRole(bytes32 role, address account) external view returns (bool)',
  'function DEFAULT_ADMIN_ROLE() external view returns (bytes32)',
  'function REGISTRAR_ROLE() external view returns (bytes32)',
  'function AUDITOR_ROLE() external view returns (bytes32)',
  'function UPGRADER_ROLE() external view returns (bytes32)',
]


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
