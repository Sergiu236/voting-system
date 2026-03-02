import { promises as fs } from "fs";
import path from "path";
import { AppError } from "../utils/app-error";

export interface CandidateRecord {
  candidateId: number;
  party: string;
  names: string[];
}

type ElectionCandidatesData = Record<string, CandidateRecord[]>;

class CandidateDataService {
  private readonly dataPath = path.resolve(process.cwd(), "src/data/candidates.json");

  public async getCandidatesByElection(electionId: number): Promise<CandidateRecord[]> {
    const allData = await this.readDataFile();
    return allData[String(electionId)] ?? [];
  }

  private async readDataFile(): Promise<ElectionCandidatesData> {
    try {
      const fileContent = await fs.readFile(this.dataPath, "utf8");
      return JSON.parse(fileContent) as ElectionCandidatesData;
    } catch (error: unknown) {
      throw new AppError("Failed to load candidate dataset", 500, {
        filePath: this.dataPath,
        reason: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }
}

export const candidateDataService = new CandidateDataService();
