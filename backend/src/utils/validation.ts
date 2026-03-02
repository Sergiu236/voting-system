import { isAddress } from "ethers";

export interface GenerateProofRequestBody {
  electionId: number;
  voterAddress: string;
}

interface ValidationSuccess {
  success: true;
  data: GenerateProofRequestBody;
}

interface ValidationFailure {
  success: false;
  error: {
    message: string;
    issues: string[];
  };
}

type ValidationResult = ValidationSuccess | ValidationFailure;

interface ElectionIdValidationSuccess {
  success: true;
  data: {
    electionId: number;
  };
}

type ElectionIdValidationResult = ElectionIdValidationSuccess | ValidationFailure;

export const validateGenerateProofRequest = (payload: unknown): ValidationResult => {
  const issues: string[] = [];

  if (!payload || typeof payload !== "object") {
    return {
      success: false,
      error: {
        message: "Request body must be an object",
        issues: ["Invalid JSON payload"],
      },
    };
  }

  const body = payload as Partial<GenerateProofRequestBody>;

  if (!Number.isInteger(body.electionId) || (body.electionId ?? -1) < 0) {
    issues.push("electionId must be a non-negative integer");
  }

  if (typeof body.voterAddress !== "string" || body.voterAddress.trim().length === 0) {
    issues.push("voterAddress must be a non-empty string");
  } else if (!isAddress(body.voterAddress)) {
    issues.push("voterAddress must be a valid Ethereum address");
  }

  if (issues.length > 0) {
    return {
      success: false,
      error: {
        message: "Validation failed",
        issues,
      },
    };
  }

  return {
    success: true,
    data: {
      electionId: body.electionId as number,
      voterAddress: body.voterAddress as string,
    },
  };
};

export const validateElectionIdParam = (electionIdRaw: string): ElectionIdValidationResult => {
  const electionId = Number.parseInt(electionIdRaw, 10);

  if (!Number.isInteger(electionId) || electionId < 0) {
    return {
      success: false,
      error: {
        message: "Validation failed",
        issues: ["electionId must be a non-negative integer"],
      },
    };
  }

  return {
    success: true,
    data: {
      electionId,
    },
  };
};
