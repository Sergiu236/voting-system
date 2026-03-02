import { Router, type Request, type Response, type NextFunction } from "express";
import { validateGenerateProofRequest } from "../utils/validation";
import { AppError } from "../utils/app-error";
import { merkleProofService } from "../services/merkle-proof.service";
import { logger } from "../utils/logger";

const router = Router();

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

export { router as proofRouter };
