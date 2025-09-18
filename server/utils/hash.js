import crypto from 'crypto';

export function createHashFromBuffer(buffer) {
  const hash = crypto.createHash('sha256');
  hash.update(buffer);
  return '0x' + hash.digest('hex');
}


