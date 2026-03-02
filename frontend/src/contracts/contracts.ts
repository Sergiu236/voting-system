import { Contract, type ContractRunner, type InterfaceAbi } from 'ethers'

// ABI imports (Hardhat artifact format — we only need the `.abi` array)
import ElectionManagerArtifact     from '@/abi/ElectionManager.json'
import BallotArtifact               from '@/abi/Ballot.json'
import BallotFactoryArtifact        from '@/abi/BallotFactory.json'
import CandidateRegistryArtifact    from '@/abi/CandidateRegistry.json'
import VoterRegistryArtifact        from '@/abi/VoterRegistry.json'
import ResultAggregatorArtifact     from '@/abi/ResultAggregator.json'
import RoleBasedAccessProxyArtifact from '@/abi/RoleBasedAccessProxy.json'
import AuditTrailArtifact           from '@/abi/AuditTrail.json'
import TallyVerifierArtifact        from '@/abi/TallyVerifier.json'

// ── Factory helpers ──────────────────────────────────────────────────────────

function makeFactory(abi: InterfaceAbi) {
  return (address: string, runner: ContractRunner): Contract =>
    new Contract(address, abi, runner)
}

export const getElectionManager     = makeFactory(ElectionManagerArtifact.abi)
export const getBallot              = makeFactory(BallotArtifact.abi)
export const getBallotFactory       = makeFactory(BallotFactoryArtifact.abi)
export const getCandidateRegistry   = makeFactory(CandidateRegistryArtifact.abi)
export const getVoterRegistry       = makeFactory(VoterRegistryArtifact.abi)
export const getResultAggregator    = makeFactory(ResultAggregatorArtifact.abi)
export const getRoleBasedAccessProxy= makeFactory(RoleBasedAccessProxyArtifact.abi)
export const getAuditTrail          = makeFactory(AuditTrailArtifact.abi)
export const getTallyVerifier       = makeFactory(TallyVerifierArtifact.abi)

// ── Convenience re-export of all ABIs (useful for event parsing, etc.) ───────

export const ABIS = {
  ElectionManager:      ElectionManagerArtifact.abi,
  Ballot:               BallotArtifact.abi,
  BallotFactory:        BallotFactoryArtifact.abi,
  CandidateRegistry:    CandidateRegistryArtifact.abi,
  VoterRegistry:        VoterRegistryArtifact.abi,
  ResultAggregator:     ResultAggregatorArtifact.abi,
  RoleBasedAccessProxy: RoleBasedAccessProxyArtifact.abi,
  AuditTrail:           AuditTrailArtifact.abi,
  TallyVerifier:        TallyVerifierArtifact.abi,
} as const
