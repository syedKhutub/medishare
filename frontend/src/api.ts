import { secureGet, KEYS } from './storage';

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || '';
export const API = `${BASE}/api`;

type FetchOpts = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: any;
  auth?: 'admin' | 'patient' | null;
};

export async function apiFetch<T = any>(path: string, opts: FetchOpts = {}): Promise<T> {
  const { method = 'GET', body, auth = null } = opts;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth === 'admin') {
    const t = await secureGet(KEYS.ADMIN_TOKEN);
    if (t) headers['Authorization'] = `Bearer ${t}`;
  } else if (auth === 'patient') {
    const t = await secureGet(KEYS.PATIENT_TOKEN);
    if (t) headers['Authorization'] = `Bearer ${t}`;
  }
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const detail = (data && (data.detail || data.message)) || `HTTP ${res.status}`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  return data as T;
}
