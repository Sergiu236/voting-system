import { Router, type Request, type Response, type NextFunction } from "express";
import { validateElectionIdParam, validateGenerateProofRequest } from "../utils/validation";
import { AppError } from "../utils/app-error";
import { merkleProofService } from "../services/merkle-proof.service";
import { candidateDataService } from "../services/candidate-data.service";
import { logger } from "../utils/logger";

const router = Router();

function getSingleParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
}

router.post("/generate-proof", async (req: Request, res: Response, next: NextFunction) => {
  const parseResult = validateGenerateProofRequest(req.body);

  if (!parseResult.success) {
    logger.warn("Validation failed on /generate-proof", {
      input: req.body,
      validationErrors: parseResult.error,
    });

    return next(new AppError("Invalid request body", 400, parseResult.error));
  }

  const input = parseResult.data;

  try {
    const proofData = await merkleProofService.generateProof(input.electionId, input.voterAddress);

    logger.info("Proof generated", {
      input,
      result: proofData,
    });

    return res.status(200).json(proofData);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";

    logger.warn("Proof generation failed", {
      input,
      error: message,
    });

    return next(error);
  }
});

router.get("/merkle-root/:electionId", async (req: Request, res: Response, next: NextFunction) => {
  const parseResult = validateElectionIdParam(getSingleParam(req.params.electionId));

  if (!parseResult.success) {
    logger.warn("Validation failed on /merkle-root/:electionId", {
      electionId: req.params.electionId,
      validationErrors: parseResult.error,
    });

    return next(new AppError("Invalid electionId parameter", 400, parseResult.error));
  }

  try {
    const result = await merkleProofService.getMerkleRoot(parseResult.data.electionId);
    return res.status(200).json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";

    logger.warn("Merkle root generation failed", {
      electionId: parseResult.data.electionId,
      error: message,
    });

    return next(error);
  }
});

router.get("/candidates/:electionId", async (req: Request, res: Response, next: NextFunction) => {
  const parseResult = validateElectionIdParam(getSingleParam(req.params.electionId));

  if (!parseResult.success) {
    logger.warn("Validation failed on /candidates/:electionId", {
      electionId: req.params.electionId,
      validationErrors: parseResult.error,
    });

    return next(new AppError("Invalid electionId parameter", 400, parseResult.error));
  }

  try {
    const electionId = parseResult.data.electionId;
    const candidates = await candidateDataService.getCandidatesByElection(electionId);

    return res.status(200).json({
      electionId,
      totalCandidates: candidates.length,
      candidates,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";

    logger.warn("Candidates dataset retrieval failed", {
      electionId: parseResult.data.electionId,
      error: message,
    });

    return next(error);
  }
});

export { router as proofRouter };
