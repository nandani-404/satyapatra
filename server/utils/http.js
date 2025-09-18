import axios from 'axios';
import { loadConfig } from '../config.js';

const config = loadConfig();

export function digilockerUrl(path) {
  return `${config.baseUrl}${path}`;
}

export async function dlGet(path, accessToken, params = {}, headers = {}) {
  const response = await axios.get(digilockerUrl(path), {
    params,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...headers
    },
    responseType: 'json'
  });
  return response.data;
}

export async function dlPost(path, accessToken, data = {}, headers = {}) {
  const response = await axios.post(digilockerUrl(path), data, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...headers
    }
  });
  return response.data;
}

export async function dlPostForm(path, accessToken, formData, headers = {}) {
  const response = await axios.post(digilockerUrl(path), formData, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...formData.getHeaders?.(),
      ...headers
    }
  });
  return response.data;
}

