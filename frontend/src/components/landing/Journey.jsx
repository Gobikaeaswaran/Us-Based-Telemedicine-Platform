import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { CalendarClock, FileCheck2, MapPin, ShieldAlert, Timer } from 'lucide-react';
import Sheet from './Sheet';

const STEPS = [
  { Icon: MapPin, title: 'Choose your state', body: 'Pick where you are right now. Only doctors licensed there are shown, so the person you see is allowed to treat you.' },
  { Icon: CalendarClock, title: 'Pick a doctor and a time', body: 'Filter by specialty and language. Open slots appear in your own US time zone.' },
  { Icon: ShieldAlert, title: 'Tell us what is wrong', body: 'Describe the main complaint and choose how to pay. Emergency signs stop the booking and point you to 911 or 988.' },
  { Icon: Timer, title: 'Check in to the waiting room', body: 'You have 15 minutes to confirm you are ready. Miss it and the visit counts as a no-show, though Medicaid patients are never charged for one.' },
  { Icon: FileCheck2, title: 'See your doctor, get your prescription', body: 'Notes are drafted for the doctor to sign. Prescriptions are signed by the doctor and download as an eRx PDF. Your record exports as HL7 FHIR R4.' },
];

function StackCard({ i, n, progress, step }) {
  const scale = useTransform(progress, [i / n, 1], [1, 1 - (n - 1 - i) * 0.04]);
  const { Icon } = step;
  return (
    <div className="sticky mb-10 last:mb-0" style={{ top: 112 + i * 26 }}>
      <motion.article
        style={{ scale, transformOrigin: '50% 0%' }}
        className={`flex min-h-[18rem] flex-col justify-between gap-8 rounded-[2rem] p-8 shadow-[0_30px_80px_-40px_rgba(12,27,72,0.55)] sm:p-10 ${
          i % 2 === 0 ? 'bg-navy text-frost' : 'bg-azure text-frost'
        }`}
      >
        <div className="flex items-start justify-between">
          <span className="font-display text-[clamp(4rem,8vw,7rem)] font-light italic leading-[0.8] text-lemon">{i + 1}</span>
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-frost/10">
            <Icon className="h-6 w-6 text-glacier" />
          </span>
        </div>
        <div>
          <h3 className="font-display text-[clamp(1.8rem,3vw,2.6rem)] font-light leading-[1.05] tracking-[-0.02em]">{step.title}</h3>
          <p className="mt-3 max-w-xl leading-relaxed text-frost/75">{step.body}</p>
        </div>
      </motion.article>
    </div>
  );
}

export default function Journey() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.3', 'end 0.9'] });
  return (
    <Sheet id="journey" className="-mt-16 bg-frost px-6 pb-48 pt-28 text-navy lg:px-12">
      <div className="mx-auto grid max-w-[1480px] gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <h2 className="font-display font-soft text-[clamp(2.4rem,5vw,4.8rem)] font-light leading-[1] tracking-[-0.03em]">How a visit works.</h2>
            <p className="mt-6 max-w-sm text-lg leading-relaxed text-navy/70">Five steps from &quot;I feel awful&quot; to a signed prescription. Most of it takes a few minutes.</p>
          </div>
        </div>
        <div className="lg:col-span-7">
          <div ref={ref}>
            {STEPS.map((s, i) => (
              <StackCard key={s.title} i={i} n={STEPS.length} progress={scrollYProgress} step={s} />
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  );
}