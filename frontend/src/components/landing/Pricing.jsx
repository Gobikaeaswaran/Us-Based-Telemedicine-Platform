import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import Sheet from './Sheet';
import TiltCard from '../fx/TiltCard';
import Counter from '../fx/Counter';
import RollButton from '../fx/Button';
import SplitText from '../fx/SplitText';

function PriceCard({ id, active, setActive, tone, accent, title, price, lead, points, cta, variant, children }) {
  const open = active === id;
  return (
    <TiltCard
      max={3}
      onPointerEnter={() => setActive(id)}
      onFocusCapture={() => setActive(id)}
      className={`flex min-h-[26rem] flex-col justify-between overflow-hidden rounded-[2.25rem] p-8 transition-[flex-grow] duration-[900ms] ease-expo lg:p-10 ${
        open ? 'lg:flex-[1.55]' : 'lg:flex-[1]'
      } ${tone}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-60 blur-3xl" style={{ background: accent }} />
      <div className="relative">
        <p className="font-display text-2xl font-[420] tracking-[-0.01em]">{title}</p>
        <p className="mt-2 max-w-sm opacity-75">{lead}</p>
      </div>

      <div className="relative mt-8">
        <div className="flex items-start font-display font-light leading-[0.8] tracking-[-0.05em]">
          <span className="mt-[0.18em] text-[clamp(2rem,4vw,3.4rem)]">$</span>
          <Counter to={price} className="text-[clamp(7rem,15vw,12rem)] tabular-nums" duration={1.6} />
        </div>
        <p className="mt-3 text-sm opacity-70">per visit, shown before you pay</p>

        <div className={`grid grid-rows-[1fr] transition-[grid-template-rows] duration-700 ease-expo ${open ? 'lg:grid-rows-[1fr]' : 'lg:grid-rows-[0fr]'}`}>
          <div className="overflow-hidden">
            <ul className="mt-6 space-y-3">
              {points.map((p) => (
                <li key={p} className="flex gap-3 text-[0.95rem] leading-snug">
                  <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={3} />
                  {p}
                </li>
              ))}
            </ul>
            {children}
            <div className="mt-7">
              <RollButton to="/auth?tab=register_patient" variant={variant} cursor="Book">
                {cta}
              </RollButton>
            </div>
          </div>
        </div>
      </div>
    </TiltCard>
  );
}

export default function Pricing({ meta }) {
  const [active, setActive] = useState('video');
  const live = meta?.default_live_video_fee_usd ?? 69;
  const express = meta?.default_async_express_fee_usd ?? 29;
  const langs = meta?.supported_languages?.length ? meta.supported_languages : ['English', 'Spanish', 'Mandarin', 'Tagalog', 'Vietnamese'];

  return (
    <Sheet id="pricing" className="-mt-16 bg-frost px-6 pb-44 pt-28 text-navy lg:px-12">
      <div className="mx-auto max-w-[1480px]">
        <h2 className="max-w-4xl font-display font-soft text-[clamp(2.4rem,5.4vw,5rem)] font-light leading-[1] tracking-[-0.03em]">
          <SplitText text="Know the price before you book." by="word" />
        </h2>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-navy/70">
          Two ways to be seen, two clear prices. Pay by card, HSA/FSA, or insurance copay.
        </p>

        <div className="mt-16 flex flex-col gap-5 lg:h-[36rem] lg:flex-row">
          <PriceCard
            id="video"
            active={active}
            setActive={setActive}
            tone="bg-navy text-frost"
            accent="rgba(47,111,196,0.7)"
            title="Live HD video visit"
            price={live}
            lead="Face to face with a doctor licensed in your state."
            points={[
              'Waiting room with a 15-minute check-in window',
              'Your chart open beside the doctor during the visit',
              'Prescriptions signed by your doctor, as an eRx PDF',
              'Your record exports as HL7 FHIR R4 JSON',
            ]}
            cta="Book a live visit"
            variant="lemon"
          />
          <PriceCard
            id="express"
            active={active}
            setActive={setActive}
            tone="bg-lemon text-navy"
            accent="rgba(255,255,255,0.7)"
            title="Async express consult"
            price={express}
            lead="No video. Write or photograph the problem, in your language."
            points={[
              'Your doctor reads an English brief and replies in the chat',
              'Attach photos for rashes, eyes, and ears',
              'Any prescription is signed by the doctor, never auto-issued',
            ]}
            cta="Start an express consult"
            variant="navy"
          >
            <div className="mt-6 flex flex-wrap gap-2">
              {langs.map((l) => (
                <span key={l} className="rounded-full border border-navy/25 px-3 py-1 text-sm">
                  {l}
                </span>
              ))}
            </div>
          </PriceCard>
        </div>
        <p className="mt-6 text-sm text-navy/55">Default fees shown. Each doctor can set their own, and you see the exact total before you pay.</p>
      </div>
    </Sheet>
  );
}