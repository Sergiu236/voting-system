import { Contract, type ContractRunner, type InterfaceAbi } from 'ethers'

// ABI imports (Hardhat artifact format — we only need the `.abi` array)
import ElectionManagerArtifact     from '@/abi/ElectionManager.json'
import BallotArtifact               from '@/abi/Ballot.json'
import CandidateRegistryArtifact    from '@/abi/CandidateRegistry.json'
import ResultAggregatorArtifact     from '@/abi/ResultAggregator.json'

// ── Factory helpers ──────────────────────────────────────────────────────────

function makeFactory(abi: InterfaceAbi) {
  return (address: string, runner: ContractRunner): Contract =>
    new Contract(address, abi, runner)
}

export const getElectionManager     = makeFactory(ElectionManagerArtifact.abi)
export const getBallot              = makeFactory(BallotArtifact.abi)
export const getCandidateRegistry   = makeFactory(CandidateRegistryArtifact.abi)
export const getResultAggregator    = makeFactory(ResultAggregatorArtifact.abi)
