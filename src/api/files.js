import api from './client.js';

export async function listIssued(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return api.get(`/files/issued${qs ? `?${qs}` : ''}`);
}

export async function downloadById(id) {
  return api.get(`/files/id/${encodeURIComponent(id)}`);
}

export async function downloadByUri(uri) {
  const qs = new URLSearchParams({ uri }).toString();
  return api.get(`/files/by-uri?${qs}`);
}

export async function xmlByUri(uri) {
  const qs = new URLSearchParams({ uri }).toString();
  return api.get(`/files/xml/by-uri?${qs}`);
}

export async function eaadhaar(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return api.get(`/files/xml/eaadhaar${qs ? `?${qs}` : ''}`);
}

export async function uploadFile(payload) {
  return api.post('/verify/file', payload);
}

export async function pullDocument(payload) {
  return api.post('/files/pull', payload);
}

