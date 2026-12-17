import { useCallback, useEffect, useState } from 'react';

// Set VITE_API_URL when the client is hosted apart from the API (or wrapped as a mobile app).
const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api`;

export const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch { /* private mode */ } },
};

export async function api(path, { method = 'GET', body, blob } = {}) {
  const token = store.get('vt-token');
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Error 503');
  }
  if (res.status === 401 && token) {
    store.set('vt-token', null);
    window.dispatchEvent(new Event('vt-signout'));
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw Object.assign(new Error(`Error ${res.status}`), data, { status: res.status });
  }
  if (res.status === 204) return null;
  return blob ? res.blob() : res.json();
}

export async function download(path, filename) {
  const url = URL.createObjectURL(await api(path, { blob: true }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const load = useCallback(async () => {
    try { setState({ data: await api(path), error: null, loading: false }); }
    catch (e) { setState({ data: null, error: e.message, loading: false }); }
  }, [path]);
  useEffect(() => {
    setState((s) => ({ ...s, loading: true }));
    load();
    // interest grows daily: refresh when the app comes back to the foreground
    const onShow = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [load]);
  return { ...state, reload: load };
}

export const niceDate = (d) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—');
