import React, { useEffect, useState } from 'react';
import { listDocuments, fetchMetadata, fetchDocumentBytes } from '../api/mock.js';
import axios from 'axios';

export default function MockDigiLockerPage() {
  const [docs, setDocs] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [meta, setMeta] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [status, setStatus] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);

  useEffect(() => {
    listDocuments().then((d) => setDocs(d.documents || [])).catch(() => setDocs([]));
  }, []);

  const handleSelect = async (id) => {
    setSelectedId(id);
    setStatus('Loading metadata...');
    const m = await fetchMetadata(id);
    setMeta(m);
    setStatus('Fetching document...');
    const blob = await fetchDocumentBytes(id);
    const url = URL.createObjectURL(blob);
    setFileUrl(url);
    setStatus('');
  };

  const handleVerify = async () => {
    if (!selectedId) return;
    setStatus('Hashing and verifying...');
    const blob = await fetchDocumentBytes(selectedId);
    const arrayBuffer = await blob.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashHex = '0x' + Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
    const formData = new FormData();
    // Alternatively, send docHash: but we'll show file-less path too
    formData.append('docHash', hashHex);
    try {
      const resp = await axios.post('/blockchain/verify', { docHash: hashHex });
      setVerifyResult(resp.data);
    } catch (e) {
      setVerifyResult({ ok: false, error: e?.response?.data?.error || 'Verify failed' });
    } finally {
      setStatus('');
    }
  };

  const handleRegister = async () => {
    if (!selectedId) return;
    setStatus('Registering on-chain...');
    const blob = await fetchDocumentBytes(selectedId);
    const arrayBuffer = await blob.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashHex = '0x' + Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
    try {
      const payload = { docHash: hashHex, metadata: JSON.stringify(meta || {}) };
      const resp = await axios.post('/blockchain/register', payload);
      setVerifyResult(resp.data);
    } catch (e) {
      setVerifyResult({ ok: false, error: e?.response?.data?.error || 'Register failed' });
    } finally {
      setStatus('');
    }
  };

  return (
    <div className="container" style={{ padding: '2rem' }}>
      <h2>Mock DigiLocker</h2>
      <p>Select a mock academic document, view metadata, and verify/register on-chain.</p>
      <div style={{ display: 'flex', gap: '1rem' }}>
        <div style={{ flex: 1 }}>
          <h3>Available Documents</h3>
          <ul>
            {docs.map((d) => (
              <li key={d.id}>
                <button onClick={() => handleSelect(d.id)}>{d.name}</button>
              </li>
            ))}
          </ul>
        </div>
        <div style={{ flex: 2 }}>
          {meta && (
            <div>
              <h3>Metadata</h3>
              <pre>{JSON.stringify(meta, null, 2)}</pre>
            </div>
          )}
          {fileUrl && (
            <div>
              <h3>Preview</h3>
              <iframe title="doc" src={fileUrl} style={{ width: '100%', height: 500, border: '1px solid #ccc' }} />
            </div>
          )}
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
            <button onClick={handleVerify} disabled={!selectedId}>Verify</button>
            <button onClick={handleRegister} disabled={!selectedId}>Register</button>
          </div>
          {status && <p>{status}</p>}
          {verifyResult && (
            <div style={{ marginTop: '1rem' }}>
              <h3>Result</h3>
              <pre>{JSON.stringify(verifyResult, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


