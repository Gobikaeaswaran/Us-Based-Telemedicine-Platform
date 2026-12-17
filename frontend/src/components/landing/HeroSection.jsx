import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck,
  ShieldCheck,
  Stethoscope,
  Pill,
  FlaskConical,
} from 'lucide-react';
import { HERO_PILLS } from '../../data/landingContent';

export default function HeroSection({ onLaunchPortal, onOpenKiosk }) {
  const [activePill, setActivePill] = useState(HERO_PILLS[0]);

  return (
    <section id="home" className="relative bg-gradient-to-b from-slate-50 to-white pt-14 pb-20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Headline & Subtext */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" />
              HL7 FHIR R4 · HIPAA 2026 Compliant Network
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-slate-900 tracking-tight leading-[1.1]">
              Smarter Triage,{' '}
              <span className="text-blue-600">Clinical Command</span> &amp; Patient Care.
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed max-w-xl">
              Manage emergency intake, nurse triage queues, physician consultations, e-prescription validation, and diagnostic lab reports in one connected healthcare platform across Salem and Tamil Nadu.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={onLaunchPortal}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-600/20 transition"
              >
                Staff Sign In &amp; Demo Roles
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onOpenKiosk}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-sm transition"
              >
                Patient Check-In Kiosk
              </button>
            </div>
          </div>

          {/* Right Column: Visual Card with Floating Status Widgets (Matches 0:39) */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 p-6 sm:p-8 text-white shadow-2xl">
              {/* Top Mini Header inside Preview */}
              <div className="flex items-center justify-between pb-6 border-b border-white/15">
                <div>
                  <p className="text-xs uppercase tracking-wider text-blue-200 font-semibold">
                    Live Clinical Command
                  </p>
                  <p className="text-lg font-bold mt-0.5">Salem &amp; Tamil Nadu Hub</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-200 text-xs font-semibold border border-emerald-300/30">
                  ● All 5 Portals Online
                </span>
              </div>

              {/* Role Metrics Grid */}
              <div className="grid grid-cols-2 gap-4 my-6">
                <div className="rounded-2xl bg-white/10 backdrop-blur p-4 border border-white/15">
                  <div className="flex items-center gap-2 text-blue-200 text-xs font-medium">
                    <Clock className="w-4 h-4" /> Nurse Triage Queue
                  </div>
                  <p className="text-2xl font-bold mt-2">11 Active</p>
                  <p className="text-xs text-amber-300 mt-1">9 Urgent / Stat Priority</p>
                </div>

                <div className="rounded-2xl bg-white/10 backdrop-blur p-4 border border-white/15">
                  <div className="flex items-center gap-2 text-blue-200 text-xs font-medium">
                    <Pill className="w-4 h-4" /> Pharmacy Validation
                  </div>
                  <p className="text-2xl font-bold mt-2">29 / 29 Rx</p>
                  <p className="text-xs text-emerald-300 mt-1">100% Dosage Verified</p>
                </div>
              </div>

              {/* Active Selected Pill Preview Bar */}
              <div className="rounded-2xl bg-white text-slate-900 p-4 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    {activePill.label}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                    {activePill.metric}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1.5">{activePill.detail}</p>
              </div>
            </div>

            {/* Floating Left Card (Like "Cover Verified" in 0:39) */}
            <div className="hidden sm:flex items-center gap-3 absolute -left-6 top-12 bg-white rounded-2xl p-3.5 shadow-xl border border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">FHIR R4 Verified</p>
                <p className="text-[11px] text-slate-500">Patient Chart Synced</p>
              </div>
            </div>

            {/* Floating Right Card (Like "Approved · 18 mins" in 0:39) */}
            <div className="hidden sm:flex items-center gap-3 absolute -right-4 bottom-24 bg-white rounded-2xl p-3.5 shadow-xl border border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Lab Panel Ready</p>
                <p className="text-[11px] text-slate-500">Dr. Maya Lin, MLS · $45.00</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 4 Interactive Feature Pills (Matches 0:39 bottom bar) */}
        <div className="mt-14 pt-8 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {HERO_PILLS.map((pill) => {
            const isSelected = activePill.id === pill.id;
            return (
              <button
                key={pill.id}
                onClick={() => setActivePill(pill)}
                className={`flex items-center justify-between px-4 py-3.5 rounded-xl border text-left transition ${
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                }`}
              >
                <span className="text-sm font-semibold">{pill.label}</span>
                <FileCheck className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-blue-600'}`} />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}