import api from './client.js';

export async function listDocuments() {
  return api.get('/mock/documents');
}

export async function fetchMetadata(id) {
  return api.get(`/mock/metadata/${encodeURIComponent(id)}`);
}

export async function fetchDocumentBytes(id) {
  // Ensure client is configured to handle arraybuffer if needed; many viewers can take Blob
  return api.get(`/mock/document/${encodeURIComponent(id)}`, { responseType: 'blob' });
}


