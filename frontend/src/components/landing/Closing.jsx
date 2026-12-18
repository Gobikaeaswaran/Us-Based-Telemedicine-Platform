import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Sheet from './Sheet';
import RollButton from '../fx/Button';
import SplitText from '../fx/SplitText';
import { PulseMark } from '../fx/Logo';
import { EASE } from '../../lib/fx';

export function Closing({ user, portalPath }) {
  return (
    <Sheet id="join" className="-mt-16 bg-lemon px-6 pb-48 pt-28 text-navy lg:px-12">
      <div className="mx-auto max-w-[1480px]">
        <h2 className="font-display font-soft text-[clamp(3rem,8.4vw,8.4rem)] font-[330] leading-[0.95] tracking-[-0.04em]">
          <span className="block"><SplitText text="Your state." /></span>
          <span className="block italic"><SplitText text="Your language." delay={0.15} /></span>
          <span className="block"><SplitText text="Your doctor." delay={0.3} /></span>
        </h2>

        <div className="mt-16 grid gap-6 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: 1, ease: EASE }} className="rounded-[2rem] bg-navy p-8 text-frost sm:p-10">
            <p className="font-display text-3xl font-light tracking-[-0.02em]">Need to see someone?</p>
            <p className="mt-3 max-w-md text-frost/70">Create a patient account, pick your state, and book in a few minutes.</p>
            <div className="mt-8">
              {user ? (
                <RollButton to={portalPath} variant="lemon" cursor="Go">Open my portal</RollButton>
              ) : (
                <RollButton to="/auth?tab=register_patient" variant="lemon" cursor="Book">Book a visit</RollButton>
              )}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: 1, ease: EASE, delay: 0.12 }} className="rounded-[2rem] border border-navy/25 p-8 sm:p-10">
            <p className="font-display text-3xl font-light tracking-[-0.02em]">Licensed in more than one state?</p>
            <p className="mt-3 max-w-md text-navy/75">Add every license with its certificate. Once we verify a state, patients there can book you.</p>
            <div className="mt-8">
              <RollButton to="/auth?tab=register_doctor" variant="outline" cursor="Join">Join as a doctor</RollButton>
            </div>
          </motion.div>
        </div>
      </div>
    </Sheet>
  );
}

export function Footer({ onNavigate }) {
  const year = new Date().getFullYear();
  return (
    <footer className="relative -mt-16 overflow-hidden rounded-t-[84px] bg-navy px-6 pb-10 pt-24 text-frost lg:px-12">
      <div className="mx-auto max-w-[1480px]">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-3 font-display text-2xl"><PulseMark /> US Telemedicine</span>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-frost/60">
              US Telemedicine is not for emergencies. In an emergency call 911. If you are in crisis, call or text 988.
            </p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 text-frost/75 lg:col-span-7 lg:grid-cols-3">
            <ul className="space-y-3">
              {[['coverage', 'Coverage'], ['pricing', 'Pricing'], ['ai-care', 'AI-assisted care'], ['safety', 'Safety'], ['journey', 'How it works']].map(([id, l]) => (
                <li key={id}><button type="button" onClick={() => onNavigate(id)} className="transition-colors hover:text-lemon">{l}</button></li>
              ))}
            </ul>
            <ul className="space-y-3">
              <li><Link to="/auth" className="transition-colors hover:text-lemon">Sign in</Link></li>
              <li><Link to="/auth?tab=register_patient" className="transition-colors hover:text-lemon">New patient</Link></li>
              <li><Link to="/auth?tab=register_doctor" className="transition-colors hover:text-lemon">Doctor signup</Link></li>
            </ul>
            <ul className="space-y-3">
              <li><Link to="/auth?role=admin" className="transition-colors hover:text-lemon">Staff console</Link></li>
            </ul>
          </nav>
        </div>

        <motion.p
          aria-hidden="true"
          initial={{ y: 80, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, margin: '-5%' }}
          transition={{ duration: 1.3, ease: EASE }}
          className="mt-20 select-none whitespace-nowrap text-center font-display text-[clamp(2.6rem,12.5vw,14rem)] font-light leading-[0.9] tracking-[-0.05em] text-outline opacity-60"
        >
          US Telemedicine
        </motion.p>
        <p className="mt-10 text-sm text-frost/45">&copy; {year} US Telemedicine. Doctors are licensed and verified in each state where they treat patients.</p>
      </div>
    </footer>
  );
}