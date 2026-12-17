import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function VisionAndCta({ onLaunchPortal }) {
  return (
    <section id="vision" className="bg-white py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* 2-Column Vision Block (Matches 0:41 top) */}
        <div className="grid md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
              OUR VISION
            </p>
            <h2 className="text-3xl font-extrabold text-slate-900 mt-2">
              Connected Care Without Delays
            </h2>
          </div>

          <div className="md:col-span-8 grid sm:grid-cols-2 gap-6 text-slate-600 text-sm leading-relaxed">
            <p>
              HealthConnect bridges the communication gap between emergency dispatch, triage nurses, outpatient physicians, pharmacists, and diagnostic laboratories across Salem and Tamil Nadu.
            </p>
            <p>
              By unifying HL7 FHIR R4 patient timelines, instant diagnostic uploads, and verified prescription workflows, clinical teams spend less time chasing paperwork and more time saving lives.
            </p>
          </div>
        </div>

        {/* Full-Width Dark Navy CTA Banner (Matches 0:41 bottom) */}
        <div className="rounded-3xl bg-[#041329] px-8 py-12 sm:px-14 sm:py-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 shadow-xl">
          <div className="max-w-2xl">
            <h3 className="text-2xl sm:text-3xl font-bold text-white">
              Ready to streamline clinical triage &amp; patient care?
            </h3>
            <p className="text-slate-300 mt-2 text-sm sm:text-base">
              Access the Clinical Command Hub with role-based dashboards or open the Patient Self-Service Check-In Kiosk.
            </p>
          </div>

          <button
            onClick={onLaunchPortal}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-slate-900 hover:bg-blue-50 font-semibold text-sm shadow-md shrink-0 transition"
          >
            Launch Portal
            <ArrowRight className="w-4 h-4 text-blue-600" />
          </button>
        </div>
      </div>
    </section>
  );
}