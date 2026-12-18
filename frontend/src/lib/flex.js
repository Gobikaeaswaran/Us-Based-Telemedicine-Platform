import { apiFetch, ApiError } from './api';

export const pickList = (d, keys = []) => {
  if (Array.isArray(d)) return d;
  if (!d || typeof d !== 'object') return [];
  const all = [...keys, 'items', 'results', 'data', 'doctors', 'appointments', 'prescriptions', 'messages', 'slots', 'labs', 'vitals'];
  for (const k of all) if (Array.isArray(d[k])) return d[k];
  return [];
};

/** POST/PUT with several body shapes. Retries on 400/415/422 only. Red-flag errors are never retried. */
export async function sendFlexible(path, method, attempts) {
  let last;
  for (const a of attempts) {
    try {
      const body = typeof a === 'function' ? a() : a;
      return await apiFetch(path, { method, body: body instanceof FormData ? body : JSON.stringify(body) });
    } catch (e) {
      last = e;
      const retry = e instanceof ApiError && [400, 415, 422].includes(e.status) && !(e.detail && e.detail.red_flag);
      if (!retry) throw e;
    }
  }
  throw last;
}

export const nameOf = (o) =>
  o?.full_name ?? o?.name ?? o?.display_name ?? ([o?.first_name, o?.last_name].filter(Boolean).join(' ') || 'Doctor');

export const humanize = (k) =>
  String(k).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).replace(/ Id\b/, ' ID').replace(/\bNpi\b/, 'NPI');

export const errText = (e) => {
  const d = e && e.detail;
  if (Array.isArray(d) && d.length) {
    return d.map((x) => (x && x.msg ? `${Array.isArray(x.loc) ? x.loc.filter((p) => p !== 'body').join('.') + ': ' : ''}${x.msg}` : String(x))).join(' | ');
  }
  return (e && e.message) || 'Something went wrong. Please try again.';
};

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function fmtWhen(v, tz, opts) {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v == null ? '' : String(v);
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
      timeZone: tz || undefined, ...(opts || {}),
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}