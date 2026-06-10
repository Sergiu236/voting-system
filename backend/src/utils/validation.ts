import { isAddress } from "ethers";

export interface GenerateProofRequestBody {
  electionId: number;
  voterAddress: string;
}

export interface GenerateTallyProofRequestBody {
  electionId: number;
  candidateIds: number[];
  votes: number[];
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

interface TallyProofValidationSuccess {
  success: true;
  data: GenerateTallyProofRequestBody;
}

type TallyProofValidationResult = TallyProofValidationSuccess | ValidationFailure;

export const validateGenerateTallyProofRequest = (payload: unknown): TallyProofValidationResult => {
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

  const body = payload as Record<string, unknown>;

  if (!Number.isInteger(body.electionId) || (body.electionId as number) < 0) {
    issues.push("electionId must be a non-negative integer");
  }

  if (!Array.isArray(body.candidateIds) || body.candidateIds.length === 0) {
    issues.push("candidateIds must be a non-empty array");
  } else if (!(body.candidateIds as unknown[]).every((x) => Number.isInteger(x) && (x as number) >= 0)) {
    issues.push("every element of candidateIds must be a non-negative integer");
  }

  if (!Array.isArray(body.votes) || body.votes.length === 0) {
    issues.push("votes must be a non-empty array");
  } else if (!(body.votes as unknown[]).every((x) => Number.isInteger(x) && (x as number) >= 0)) {
    issues.push("every element of votes must be a non-negative integer");
  }

  if (
    Array.isArray(body.candidateIds) &&
    Array.isArray(body.votes) &&
    body.candidateIds.length !== body.votes.length
  ) {
    issues.push("candidateIds and votes must have the same length");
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
      candidateIds: body.candidateIds as number[],
      votes: body.votes as number[],
    },
  };
};
