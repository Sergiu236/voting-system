import { promises as fs } from "fs";
import path from "path";
import { AppError } from "../utils/app-error";

type ElectionVotersData = Record<string, string[]>;

class VoterDataService {
  private readonly dataPath = path.resolve(process.cwd(), "src/data/voters.json");

  public async getVotersByElection(electionId: number): Promise<string[]> {
    const allData = await this.readDataFile();
    return allData[String(electionId)] ?? [];
  }

  private async readDataFile(): Promise<ElectionVotersData> {
    try {
      const fileContent = await fs.readFile(this.dataPath, "utf8");
      return JSON.parse(fileContent) as ElectionVotersData;
    } catch (error: unknown) {
      throw new AppError("Failed to load voter dataset", 500, {
        filePath: this.dataPath,
        reason: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }
}

export const voterDataService = new VoterDataService();
