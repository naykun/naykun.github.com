// Only a shared site key travels over the network. No per-browser identifiers.
const endpoint = 'https://abacus.jasoncameron.dev';
const key = 'naykun.github.io/visitor-grains-v1';
const marker = 'visitor-grains-v1';

export function cachedTotal(storage?: Storage) {
  try {
    const n = Number(storage?.getItem(marker));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  } catch { return 0; }
}

export async function readVisitors(storage?: Storage, preview = false) {
  let first = false;
  try {
    if (storage && storage.getItem(marker) === null) {
      // Claim before sending. A refresh can interrupt the response even when
      // the server already counted us. Never replay an ambiguous increment.
      storage.setItem(marker, 'pending');
      first = true;
    }
  } catch { /* Without durable storage we can only read the total. */ }

  return requestTotal(first, preview, storage);
}

async function requestTotal(first: boolean, preview: boolean, storage?: Storage) {
  const action = first ? 'hit' : 'get';
  const url = preview ? `/__visitors/${action}` : `${endpoint}/${action}/${key}`;
  const response = await fetch(url, {
    credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
    keepalive: first, signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    // A rate-limited request was explicitly rejected and is safe to retry.
    if (first && response.status === 429) storage?.removeItem(marker);
    return;
  }
  const {value} = await response.json();
  if (!Number.isSafeInteger(value) || value < 1) return;
  try { storage?.setItem(marker, String(value)); } catch {}
  return { total: value as number, first };
}

export function watchVisitors(show: (total: number, first: boolean) => void) {
  const preview = import.meta.env.DEV;
  if (!preview && location.origin !== 'https://naykun.github.io') return;
  let storage: Storage | undefined;
  try { storage = window.localStorage; } catch {}
  const cached = cachedTotal(storage);
  if (cached) show(cached, false);
  let lastCheck = -Infinity;
  async function check() {
    if (document.hidden || !navigator.onLine || performance.now() - lastCheck < 90000) return;
    lastCheck = performance.now();
    try {
      const read = () => readVisitors(storage, preview);
      const result = navigator.locks ? await navigator.locks.request(marker, read) : await read();
      if (result) show(result.total, result.first);
    } catch { /* Keep the cached sky if offline, blocked or timed out. */ }
  }
  if (import.meta.env.DEV) {
    document.addEventListener('click', async event => {
      if (!(event.target instanceof Element && event.target.closest('[data-simulate]'))) return;
      try {
        const simulated = await requestTotal(true, true);
        if (simulated) show(simulated.total, true);
      } catch { /* The preview server may be restarting. */ }
    });
  }
  void check();
  document.addEventListener('visibilitychange', check);
  window.addEventListener('online', check);
  window.setInterval(check, 90000);
}
