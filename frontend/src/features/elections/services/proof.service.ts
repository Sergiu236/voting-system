import logger from '@/logger'

const log = logger.withContext('ProofService')

export interface GeneratedProof {
  index: number
  voterHash: string
  proof: string[]
}

interface GenerateProofPayload {
  electionId: number
  voterAddress: string
}

const BACKEND_BASE_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:4000'

export async function generateProof(
  electionId: number,
  voterAddress: string,
): Promise<GeneratedProof> {
  const payload: GenerateProofPayload = { electionId, voterAddress }
  const endpoint = `${BACKEND_BASE_URL}/generate-proof`

  log.info('Requesting proof from backend', { endpoint, payload })

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const responseBody = (await response.json().catch(() => null)) as
    | { message?: string; details?: unknown }
    | GeneratedProof
    | null

  if (!response.ok) {
    const message =
      responseBody && 'message' in responseBody && typeof responseBody.message === 'string'
        ? responseBody.message
        : `Proof service error (${response.status})`

    log.error('Proof request failed', {
      payload,
      status: response.status,
      responseBody,
    })
    throw new Error(message)
  }

  const proofData = responseBody as GeneratedProof

  if (
    typeof proofData?.index !== 'number' ||
    typeof proofData?.voterHash !== 'string' ||
    !Array.isArray(proofData?.proof)
  ) {
    log.error('Invalid proof response shape', { payload, responseBody: proofData })
    throw new Error('Invalid proof response from backend')
  }

  log.success('Proof generated successfully', {
    electionId,
    voterAddress,
    index: proofData.index,
    proofLength: proofData.proof.length,
  })

  return proofData
}
