import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F4F7FA]">
      {/* Left Deep Midnight Navy Panel (Matches Landing Page Dark Sections) */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#041329] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="space-y-8 relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D5CE5] text-white">
              <Activity className="h-5 w-5" />
            </span>
            <span className="text-xl font-black tracking-tight">
              TeleMed<span className="text-blue-400">Care</span>
            </span>
          </Link>

          <div className="space-y-4 pt-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-bold text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              HL7 FHIR R4 · HIPAA &amp; HITECH Compliant
            </span>
            <h1 className="text-3xl font-black leading-tight">
              Connected Clinical Command &amp; Patient Care.
            </h1>
            <p className="text-sm text-slate-400 leading-6">
              Access verified doctor consultations, guided pre-visit symptom intake, nurse triage queues, and validated e-prescriptions in one unified workspace.
            </p>
          </div>

          <ul className="space-y-3 text-sm text-slate-300 pt-2">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0" />
              US State Medical Board Verified Clinicians
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0" />
              Role-Based Portals for Patients, Doctors &amp; Staff
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0" />
              End-to-End Encrypted Health Records &amp; Rx Slips
            </li>
          </ul>
        </div>

        <p className="text-xs text-slate-500 relative z-10">
          Emergency: Dial 911 · Mental Health Crisis: Dial or Text 988
        </p>
      </div>

      {/* Right White Form Surface */}
      <div className="lg:col-span-7 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-md">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#1D5CE5] mb-8"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>

          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-black text-slate-900">{title}</h2>
            {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}