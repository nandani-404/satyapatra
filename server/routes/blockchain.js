import express from 'express';
import multer from 'multer';
import { createHashFromBuffer } from '../utils/hash.js';
import { getBlockchainClient } from '../utils/blockchain.js';
import { logAuditEvent, AUDIT_ACTIONS } from '../utils/audit.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// POST /blockchain/register
router.post('/register', upload.single('file'), async (req, res, next) => {
  try {
    const { issuer, metadata, docHash } = req.body;
    let finalHashHex = docHash;

    if (!finalHashHex && req.file && req.file.buffer) {
      finalHashHex = createHashFromBuffer(req.file.buffer);
    }

    if (!finalHashHex) {
      return res.status(400).json({ error: 'Provide a file or docHash' });
    }

    const client = await getBlockchainClient();
    const bytes32Hash = client.hashHexToBytes32(finalHashHex);
    const { txHash, blockNumber, contractAddress, network } = await client.addCertificate(bytes32Hash, issuer, metadata || '');

    await logAuditEvent({
      actorUserId: req.user?.id || 'system',
      actorRole: req.user?.role || 'SYSTEM',
      actorEmail: req.user?.email || 'system',
      action: AUDIT_ACTIONS.CREDENTIAL_GENERATE,
      targetType: 'VERIFICATION',
      targetId: finalHashHex,
      targetName: 'Blockchain Certificate',
      success: true,
      metadata: {
        docHash: finalHashHex,
        txHash,
        status: 'submitted',
        blockNumber,
        issuer: issuer || client.issuerAddress,
        network,
        contractAddress
      },
      request: req
    });

    return res.json({
      ok: true,
      docHash: finalHashHex,
      txHash,
      blockNumber,
      contractAddress,
      network
    });
  } catch (err) {
    next(err);
  }
});

// POST /blockchain/verify
router.post('/verify', upload.single('file'), async (req, res, next) => {
  try {
    const { docHash } = req.body;
    let finalHashHex = docHash;

    if (!finalHashHex && req.file && req.file.buffer) {
      finalHashHex = createHashFromBuffer(req.file.buffer);
    }

    if (!finalHashHex) {
      return res.status(400).json({ error: 'Provide a file or docHash' });
    }

    const client = await getBlockchainClient();
    const bytes32Hash = client.hashHexToBytes32(finalHashHex);
    const result = await client.verifyCertificate(bytes32Hash);

    await logAuditEvent({
      actorUserId: req.user?.id || 'system',
      actorRole: req.user?.role || 'SYSTEM',
      actorEmail: req.user?.email || 'system',
      action: AUDIT_ACTIONS.VERIFICATION_REQUEST,
      targetType: 'VERIFICATION',
      targetId: finalHashHex,
      targetName: 'Blockchain Verification',
      success: true,
      metadata: {
        docHash: finalHashHex,
        exists: result.exists,
        issuer: result.issuer,
        timestamp: result.timestamp,
        network: result.network,
        contractAddress: result.contractAddress
      },
      request: req
    });

    return res.json({ ok: true, docHash: finalHashHex, ...result });
  } catch (err) {
    next(err);
  }
});

export default router;


