# Off-chain Merkle Proof Backend

Node.js + TypeScript + Express service that generates Merkle proofs for voter allowlists.

## Stack

- Express
- TypeScript (strict)
- merkletreejs
- keccak256
- ethers (ABI encoding)
- winston + winston-daily-rotate-file

## Project Structure

```txt
backend/
  src/
    routes/
      proof.routes.ts
    services/
      merkle-proof.service.ts
      voter-data.service.ts
    utils/
      app-error.ts
      error-handler.ts
      logger.ts
      validation.ts
    data/
      voters.json
    index.ts
  logs/ (auto-created)
  package.json
  tsconfig.json
```

## Install

From `backend/`:

```bash
npm install
```

If needed (fresh setup):

```bash
npm init -y
npm install express merkletreejs keccak256 ethers winston winston-daily-rotate-file
npm install --save-dev typescript @types/node @types/express ts-node-dev
npx tsc --init
```

## Run

Development:

```bash
npm run dev
```

Build:

```bash
npm run build
```

Production:

```bash
npm start
```

Default server URL: `http://localhost:4000`

## API

### POST /generate-proof

Request body:

```json
{
  "electionId": 1,
  "voterAddress": "0x2222222222222222222222222222222222222222"
}
```

### GET /merkle-root/:electionId

Success response:

```json
{
  "electionId": 1,
  "totalVoters": 4,
  "merkleRoot": "0x..."
}
```

### GET /candidates/:electionId

Success response:

```json
{
  "electionId": 1,
  "totalCandidates": 2,
  "candidates": [
    {
      "candidateId": 1,
      "party": "Forward Alliance",
      "names": ["Andrei Popescu", "Ioana Ionescu"]
    }
  ]
}
```

Success response:

```json
{
  "index": 1,
  "voterHash": "0x...",
  "proof": ["0x...", "0x..."]
}
```

Validation error response:

```json
{
  "message": "Invalid request body",
  "details": {
    "message": "Validation failed",
    "issues": [
      "electionId must be a non-negative integer",
      "voterAddress must be a valid Ethereum address"
    ]
  }
}
```

## Hashing Compatibility with Solidity

Leaf formula matches Solidity exactly:

```solidity
keccak256(abi.encode(index, voterAddress))
```

Implementation details:

- ABI encoding via `ethers` AbiCoder
- Keccak hashing via `keccak256`
- Merkle tree via `merkletreejs`
- Pair sorting enabled (`sortPairs: true`)

## Mock Dataset

Voters are loaded from:

- `src/data/voters.json`

Format:

```json
{
  "1": [
    {
      "address": "0x...",
      "cnp": "198...",
      "county": "Bucharest",
      "age": 28
    }
  ]
}
```

Candidates dataset:

- `src/data/candidates.json`

## Logging and Audit Trail

Logs are JSON-formatted and written to:

- `logs/backend-YYYY-MM-DD.log` (daily rotation)

Logged events include:

- Incoming requests (method/path/query)
- Successful proof generation (input + generated output)
- Validation warnings (input + validation issues)
- Handled and unhandled failures (context + details)

Retention:

- Daily files kept for 30 days (`maxFiles: 30d`)

## Environment Variables

- `PORT` (default: `4000`)
- `LOG_LEVEL` (default: `info`)

## Notes (Windows PowerShell)

If PowerShell blocks `npm` script execution due to execution policy, use:

```powershell
npm.cmd run build
npm.cmd run dev
```
