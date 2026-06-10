import { AbiCoder, getAddress } from "ethers";
import { MerkleTree } from "merkletreejs";
import keccak256 from "keccak256";
import { voterDataService } from "./voter-data.service";
import { AppError } from "../utils/app-error";

export interface ProofResponse {
  index: number;
  voterHash: string;
  proof: string[];
}

export interface MerkleRootResponse {
  electionId: number;
  totalVoters: number;
  merkleRoot: string;
}

class MerkleProofService {
  private readonly abiCoder = AbiCoder.defaultAbiCoder();

  public async generateProof(electionId: number, voterAddress: string): Promise<ProofResponse> {
    const voters = await voterDataService.getVoterAddressesByElection(electionId);

    if (voters.length === 0) {
      throw new AppError("No voters found for election", 404, { electionId });
    }

    const normalizedVoters = voters.map((address) => getAddress(address));
    const normalizedTarget = getAddress(voterAddress);
    const index = normalizedVoters.findIndex((address) => address === normalizedTarget);

    if (index < 0) {
      throw new AppError("Voter address not found in election list", 404, {
        electionId,
        voterAddress: normalizedTarget,
      });
    }

    const leaves = normalizedVoters.map((address, voterIndex) =>
      this.computeLeaf(voterIndex, address),
    );

    const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
    const targetLeaf = leaves[index];

    if (!targetLeaf) {
      throw new AppError("Failed to resolve target leaf", 500, {
        electionId,
        voterAddress: normalizedTarget,
        index,
      });
    }

    const proof = tree.getHexProof(targetLeaf);

    const voterHash = this.abiCoder.encode(["address"], [normalizedTarget]);

    return {
      index,
      voterHash,
      proof,
    };
  }

  public async getVoterIndex(
    electionId: number,
    voterAddress: string,
  ): Promise<{ electionId: number; voterAddress: string; index: number }> {
    const voters = await voterDataService.getVoterAddressesByElection(electionId);

    if (voters.length === 0) {
      throw new AppError("No voters found for election", 404, { electionId });
    }

    const normalizedVoters = voters.map((address) => getAddress(address));
    const normalizedTarget = getAddress(voterAddress);
    const index = normalizedVoters.findIndex((address) => address === normalizedTarget);

    if (index < 0) {
      throw new AppError("Voter address not found in election list", 404, {
        electionId,
        voterAddress: normalizedTarget,
      });
    }

    return { electionId, voterAddress: normalizedTarget, index };
  }

  public async getMerkleRoot(electionId: number): Promise<MerkleRootResponse> {
    const voters = await voterDataService.getVoterAddressesByElection(electionId);

    if (voters.length === 0) {
      throw new AppError("No voters found for election", 404, { electionId });
    }

    const normalizedVoters = voters.map((address) => getAddress(address));
    const leaves = normalizedVoters.map((address, voterIndex) =>
      this.computeLeaf(voterIndex, address),
    );

    const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
    const root = tree.getRoot();

    return {
      electionId,
      totalVoters: normalizedVoters.length,
      merkleRoot: `0x${root.toString("hex")}`,
    };
  }

  private computeLeaf(index: number, voterAddress: string): Buffer {
    const encoded = this.abiCoder.encode(["uint256", "address"], [index, voterAddress]);
    return keccak256(Buffer.from(encoded.slice(2), "hex"));
  }
}

export const merkleProofService = new MerkleProofService();
