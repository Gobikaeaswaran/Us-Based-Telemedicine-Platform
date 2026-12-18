import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import Sheet from './Sheet';
import LiveNumber from '../fx/LiveNumber';
import { EASE } from '../../lib/fx';

const GRID = {
  AK: [0, 0], ME: [10, 0], VT: [9, 1], NH: [10, 1],
  WA: [0, 2], ID: [1, 2], MT: [2, 2], ND: [3, 2], MN: [4, 2], IL: [5, 2], WI: [6, 2], MI: [7, 2], NY: [8, 2], RI: [9, 2], MA: [10, 2],
  OR: [0, 3], NV: [1, 3], WY: [2, 3], SD: [3, 3], IA: [4, 3], IN: [5, 3], OH: [6, 3], PA: [7, 3], NJ: [8, 3], CT: [9, 3],
  CA: [0, 4], UT: [1, 4], CO: [2, 4], NE: [3, 4], MO: [4, 4], KY: [5, 4], WV: [6, 4], VA: [7, 4], MD: [8, 4], DE: [9, 4],
  AZ: [1, 5], NM: [2, 5], KS: [3, 5], AR: [4, 5], TN: [5, 5], NC: [6, 5], SC: [7, 5], DC: [8, 5],
  OK: [3, 6], LA: [4, 6], MS: [5, 6], AL: [6, 6], GA: [7, 6],
  HI: [0, 7], TX: [3, 7], FL: [8, 7],
};

function Tile({ code, name, col, row, count, selected, onPick }) {
  const known = count != null;
  const has = known && count > 0;
  const alpha = has ? Math.min(1, 0.4 + count * 0.18) : 0;
  return (
    <motion.button
      type="button"
      onClick={() => onPick(code)}
      onPointerEnter={() => onPick(code, true)}
      onFocus={() => onPick(code, true)}
      aria-label={`${name}: ${known ? `${count} doctor${count === 1 ? '' : 's'}` : 'checking'}`}
      aria-pressed={selected}
      style={{
        gridColumn: col + 1,
        gridRow: row + 1,
        backgroundColor: has ? `rgba(98,167,234,${alpha})` : 'rgba(238,244,252,0.05)',
        boxShadow: has ? `0 0 ${14 + count * 6}px rgba(98,167,234,${alpha * 0.45})` : 'none',
        borderColor: selected ? '#F2EA1E' : has ? 'rgba(169,205,244,0.5)' : 'rgba(238,244,252,0.12)',
        transition: 'background-color .7s, box-shadow .7s, border-color .3s',
      }}
      initial={{ opacity: 0, scale: 0.3, y: 24 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, margin: '-8%' }}
      transition={{ duration: 0.8, ease: EASE, delay: (col + row) * 0.035 }}
      whileHover={{ y: -6, scale: 1.14, transition: { type: 'spring', stiffness: 420, damping: 18 } }}
      whileTap={{ scale: 0.95 }}
      className={`relative aspect-square rounded-[24%] border text-[clamp(0.55rem,1.15vw,0.9rem)] font-semibold ${has && alpha > 0.55 ? 'text-navy' : 'text-frost/70'}`}
    >
      {has && (
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-tile-wave rounded-[inherit] bg-frost"
          style={{ animationDelay: `${(col + row) * 0.2}s` }}
        />
      )}
      <span className="relative">{code}</span>
    </motion.button>
  );
}

export default function Coverage({ coverage, states }) {
  const [selected, setSelected] = useState('TX');
  const [hovered, setHovered] = useState(null);
  const current = hovered || selected;
  const byCode = useMemo(() => Object.fromEntries((states || []).map((s) => [s.code, s.name])), [states]);
  const list = useMemo(() => (states || []).filter((s) => GRID[s.code]), [states]);
  const count = coverage.byState[current];
  const checking = !coverage.done;

  const pick = (code, hover) => {
    if (hover) setHovered(code);
    else {
      setSelected(code);
      setHovered(null);
    }
  };

  return (
    <Sheet id="coverage" className="-mt-16 bg-navy-800 px-6 pb-44 pt-28 text-frost lg:px-12">
      <div className="mx-auto grid max-w-[1480px] gap-16 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <h2 className="font-display font-soft text-[clamp(2.4rem,5vw,4.6rem)] font-light leading-[1] tracking-[-0.03em]">
            Every state and D.C., checked live.
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-frost/70">
            The moment this page opens, we ask for the doctor roster in each of the 51 jurisdictions. Tap a state to see who is ready there.
          </p>

          <div className="mt-12 border-t border-frost/15 pt-8">
            <div className="font-display text-[clamp(5.5rem,14vw,11rem)] font-light leading-[0.85] tracking-[-0.05em] tabular-nums text-lemon">
              <LiveNumber value={coverage.total} />
            </div>
            <p className="mt-4 text-frost/75" aria-live="polite">
              verified doctors, {coverage.covered} of {coverage.totalStates} jurisdictions covered
            </p>
            <div className="mt-5 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-frost/10">
              <motion.div
                className="h-full origin-left rounded-full bg-gradient-to-r from-glacier to-lemon"
                animate={{ scaleX: coverage.totalStates ? coverage.loaded / coverage.totalStates : 0 }}
                transition={{ duration: 0.5, ease: EASE }}
              />
            </div>
            <p className="mt-2 text-sm text-frost/50">{checking ? `Checking licenses ${coverage.loaded} / ${coverage.totalStates}` : 'All jurisdictions checked'}</p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="grid gap-[clamp(3px,0.8vw,10px)]" style={{ gridTemplateColumns: 'repeat(11, minmax(0, 1fr))' }} role="group" aria-label="Doctor availability by state">
            {list.map((s) => {
              const [col, row] = GRID[s.code];
              return <Tile key={s.code} code={s.code} name={s.name} col={col} row={row} count={coverage.byState[s.code]} selected={selected === s.code} onPick={pick} />;
            })}
          </div>

          <div className="mt-8 min-h-[7.5rem] rounded-3xl border border-frost/12 bg-navy-950/50 p-6 backdrop-blur" onPointerLeave={() => setHovered(null)}>
            <AnimatePresence mode="wait">
              <motion.div
                key={current}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="font-display text-3xl font-light tracking-[-0.02em]">{byCode[current] || current}</p>
                  <p className="mt-1 text-frost/65">
                    {count == null ? 'Checking the roster...' : count === 0 ? 'No doctors listed here yet' : `${count} verified doctor${count === 1 ? '' : 's'} ready to book`}
                  </p>
                </div>
                <Link
                  to="/auth?tab=register_patient"
                  className="group inline-flex items-center gap-2 rounded-full bg-glacier px-5 py-3 text-sm font-semibold text-navy transition-colors hover:bg-lemon"
                >
                  Book in {byCode[current] || current}
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-500 ease-expo group-hover:rotate-45" />
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </Sheet>
  );
}