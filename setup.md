## Blockchain Setup Guide

This document explains how to set up, deploy, and integrate the blockchain module for certificate authenticity on a public testnet (Polygon Mumbai or Ethereum Sepolia).

### Prerequisites
- Node.js 16+ and npm
- Testnet wallet with test ETH/MATIC (e.g., MetaMask)
- RPC endpoint (Alchemy/Infura/QuickNode, etc.)

### Chain choice
- Use Polygon Mumbai for lower fees and quick confirmations.
- Use Ethereum Sepolia for Ethereum alignment.

### 1) Install dependencies
From the project root:

```bash
cd blockchain
npm install
```

If you see peer-dependency warnings, you can use legacy peer deps:

```bash
npm install --legacy-peer-deps
```

### 2) Configure environment
Create `blockchain/.env` with the following values:

```bash
SEPOLIA_RPC_URL=
MUMBAI_RPC_URL=
PRIVATE_KEY=
ETHERSCAN_API_KEY=
POLYGONSCAN_API_KEY=
```

- Set one of the RPC URLs based on your chosen network.
- `PRIVATE_KEY` should be the issuer/owner wallet private key for deployments and writes.

Create or update project root `.env` for backend usage:

```bash
BLOCKCHAIN_NETWORK=mumbai # or sepolia
CERTIFICATE_REGISTRY_ADDRESS=0xYourDeployedContractAddress
MUMBAI_RPC_URL=
SEPOLIA_RPC_URL=
PRIVATE_KEY=
ALLOWED_ORIGINS=http://localhost:5173
SESSION_SECRET=replace_me
```

### 3) Compile and deploy the contract
From `blockchain/`:

```bash
npx hardhat compile
npx hardhat run scripts/deploy.js --network mumbai   # or --network sepolia
```

Copy the printed contract address into `CERTIFICATE_REGISTRY_ADDRESS` in your root `.env`.

Optional: verify on explorer (if API key provided):

```bash
npx hardhat verify --network mumbai 0xDeployedAddress
```

### 4) Start backend
From project root:

```bash
npm run server
```

Health check:

```bash
GET http://localhost:8080/health
```

### 5) Register and verify via API

Register (multipart form-data; either provide a file or a precomputed `docHash`):

```bash
POST http://localhost:8080/blockchain/register
form-data:
  file: <pdf|image|xml>
  issuer: 0xIssuerAddress (optional; defaults to owner)
  metadata: {"name":"Alice","roll":"R123","universityCode":"UNI001","year":"2025"}
```

or JSON payload:

```bash
POST http://localhost:8080/blockchain/register
Content-Type: application/json
{
  "docHash": "0x<sha256-hex>",
  "issuer": "0xIssuerAddress",
  "metadata": "{\"name\":\"Alice\",\"roll\":\"R123\",\"universityCode\":\"UNI001\",\"year\":\"2025\"}"
}
```

Verify:

```bash
POST http://localhost:8080/blockchain/verify
form-data:
  file: <pdf|image|xml>
```

or JSON:

```bash
POST http://localhost:8080/blockchain/verify
Content-Type: application/json
{
  "docHash": "0x<sha256-hex>"
}
```

Response contains existence flag, issuer, timestamp, and metadata. For successful register, you’ll also get `txHash` and `blockNumber` which you can view on Polygonscan/Etherscan.

### 6) Frontend wiring
- Verification screen: POST to `/blockchain/verify` with uploaded file; display result, block number, and timestamp.
- Admin panel: show registered certificates, saved tx hashes, and provide explorer links.

### 7) DigiLocker integration
- When a document is pulled from DigiLocker, hash its bytes (SHA-256) and call `/blockchain/verify`.
- If not found, allow authorized issuer to call `/blockchain/register`.

### 8) Security notes
- Only the contract owner can call `addCertificate` to prevent spam. Keep `PRIVATE_KEY` secure.
- Store `txHash` and status for audit. This repo uses JSON files under `server/data/`; you can replace with SQLite/Postgres.
- Consider rate limits and IP allowlists on `/blockchain/register`.

### 9) Troubleshooting
- ABI not found: ensure `npx hardhat compile` completed and artifacts exist under `blockchain/artifacts/...`.
- Unauthorized add: confirm deployer wallet is the one performing `addCertificate` (contract owner).
- Peer deps: retry `npm install --legacy-peer-deps` in `blockchain/`.

### 10) Contract interface
- Contract: `CertificateRegistry` (Solidity 0.8.20)
- Functions:
  - `addCertificate(bytes32 docHash, address issuer, string metadata)`
  - `verifyCertificate(bytes32 docHash) returns (bool,address,uint256,string)`
  - `getAllCertificates() returns (bytes32[], Certificate[])` (admin analytics; use carefully due to gas)



### 11) Mock DigiLocker Environment (Local, No Real Credentials)

This project includes a full-featured mock DigiLocker to simulate listing, fetching, and verifying academic documents end-to-end without live DigiLocker credentials.

Setup:

1. Seed sample documents (10 PDFs) and metadata:

```bash
npm run seed:mock
```

This generates PDFs under `server/mock/documents` and a `server/mock/metadata.json` file.

2. Start backend and frontend:

```bash
npm run server
# in another terminal
npm run dev
```

3. Open the app and navigate to `/mock` to use the Mock DigiLocker UI.

Mock APIs (no auth required):

- `GET /mock/documents` → List available documents
  - Response: `{ documents: [{ id, name, filename, type }] }`
- `GET /mock/metadata/:id` → Metadata for a document id
  - Response: `{ id, name, filename, type, studentName, rollNumber, universityCode, year, documentType, hashedId }`
- `GET /mock/document/:id` → File bytes (PDF/image)

Frontend flow (`/mock` page):

- Lists documents, fetches metadata, previews the PDF
- Computes SHA-256 in the browser and calls `/blockchain/verify`
- Can register the document on-chain via `/blockchain/register` (requires blockchain to be configured per sections above)

Notes:

- Only the hash and metadata are intended to go on-chain. Files remain off-chain in `server/mock/documents`.
- You can add more sample docs by editing `server/mock/metadata.json` and placing files in `server/mock/documents` (or extend the seed script).
- For protected registration, add auth or IP allowlist at `/blockchain/register` if exposing beyond local.

### 12) Local JWT Auth (email/password)

Base URL: `/auth`

- Signup (user)
  - POST `/auth/signup`
  - Body JSON: `{ "name": "Alice", "email": "alice@example.com", "password": "secret" }`
  - Response: `{ user, token }`

- Signup (admin: university/college)
  - POST `/auth/signup-admin`
  - Body JSON: `{ "name": "Registrar", "email": "uni@example.com", "password": "secret", "orgName": "My University" }`
  - Response: `{ user, token }`

- Login
  - POST `/auth/login`
  - Body JSON: `{ "email": "alice@example.com", "password": "secret" }`
  - Response: `{ user, token }`

- Me
  - GET `/auth/me`
  - Header: `Authorization: Bearer <token>`
  - Response: `{ user }`

Environment variables:

```
JWT_SECRET=change_this_jwt_secret
JWT_EXPIRES_IN=8h
```