import React from 'react';
import { motion } from 'framer-motion';
import { EASE } from '../../lib/fx';

export default function SplitText({ text, as = 'span', by = 'char', play, delay = 0, stagger, duration = 1, className = '' }) {
  const Tag = motion[as] || motion.span;
  const step = stagger ?? (by === 'char' ? 0.026 : 0.07);
  const words = text.split(' ');
  const container = { hidden: {}, show: { transition: { staggerChildren: step, delayChildren: delay } } };
  const item = {
    hidden: { y: '118%', rotate: by === 'char' ? 5 : 2, opacity: 0 },
    show: { y: '0%', rotate: 0, opacity: 1, transition: { duration, ease: EASE } },
  };
  const driver =
    play === undefined
      ? { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '-12% 0px' } }
      : { initial: 'hidden', animate: play ? 'show' : 'hidden' };

  return (
    <Tag className={className} aria-label={text} variants={container} {...driver}>
      {words.map((w, wi) => (
        <React.Fragment key={wi}>
          <span aria-hidden="true" className="-my-[0.12em] -mr-[0.06em] inline-block overflow-hidden py-[0.12em] pr-[0.06em] align-bottom">
            {by === 'char' ? (
              w.split('').map((c, ci) => (
                <motion.span key={ci} variants={item} className="inline-block will-change-transform">
                  {c}
                </motion.span>
              ))
            ) : (
              <motion.span variants={item} className="inline-block will-change-transform">
                {w}
              </motion.span>
            )}
          </span>
          {wi < words.length - 1 ? ' ' : null}
        </React.Fragment>
      ))}
    </Tag>
  );
}