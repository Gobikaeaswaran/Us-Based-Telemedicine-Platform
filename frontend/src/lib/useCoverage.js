import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from './api';

const pickList = (d) => (Array.isArray(d) ? d : d?.doctors || d?.results || d?.items || d?.data || []);

export default function useCoverage(states) {
  const [snap, setSnap] = useState({ byState: {}, total: 0, loaded: 0, done: false });

  useEffect(() => {
    if (!states || !states.length) return undefined;
    let cancelled = false;
    const seen = new Set();
    const counts = {};
    let listings = 0;
    let loaded = 0;
    const queue = states.map((s) => s.code);
    const flush = (done) => {
      if (!cancelled) setSnap({ byState: { ...counts }, total: seen.size || listings, loaded, done: !!done });
    };
    const worker = async () => {
      while (queue.length && !cancelled) {
        const code = queue.shift();
        try {
          const list = pickList(await apiFetch(`/doctors/discover?state=${code}`));
          counts[code] = list.length;
          listings += list.length;
          list.forEach((d) => {
            const id = d?.doctor_id ?? d?.id ?? d?.user_id;
            if (id != null) seen.add(id);
          });
        } catch {
          counts[code] = 0;
        }
        loaded += 1;
        flush(false);
      }
    };
    Promise.all(Array.from({ length: 5 }, worker)).then(() => flush(true));
    return () => {
      cancelled = true;
    };
  }, [states]);

  const covered = useMemo(() => Object.values(snap.byState).filter((n) => n > 0).length, [snap.byState]);
  return { ...snap, covered, totalStates: states?.length || 51 };
}