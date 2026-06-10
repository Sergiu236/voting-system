import { AbiCoder } from "ethers";
import keccak256 from "keccak256";
import { AppError } from "../utils/app-error";

export interface TallyProofInputs {
  electionId: number;
  candidateIds: number[];
  votes: number[];
}

export interface TallyProofResponse {
  proof: string;
  publicInputs: string;
  inputs: TallyProofInputs;
}

class TallyProofService {
  private readonly abiCoder = AbiCoder.defaultAbiCoder();

  public generateTallyProof(
    electionId: number,
    candidateIds: number[],
    votes: number[],
  ): TallyProofResponse {
    if (candidateIds.length !== votes.length) {
      throw new AppError("candidateIds and votes length mismatch", 400, {
        electionId,
        candidateIdsLength: candidateIds.length,
        votesLength: votes.length,
      });
    }

    if (candidateIds.length === 0) {
      throw new AppError("candidateIds must be non-empty", 400, { electionId });
    }

    const publicInputs = this.abiCoder.encode(
      ["uint256", "uint256[]", "uint256[]"],
      [
        BigInt(electionId),
        candidateIds.map(BigInt),
        votes.map(BigInt),
      ],
    );

    const proofBuffer = keccak256(Buffer.from(publicInputs.slice(2), "hex"));
    const proof = `0x${proofBuffer.toString("hex")}`;

    return {
      proof,
      publicInputs,
      inputs: {
        electionId,
        candidateIds,
        votes,
      },
    };
  }
}

export const tallyProofService = new TallyProofService();
