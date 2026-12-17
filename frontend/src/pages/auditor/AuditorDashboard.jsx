import React, { useState } from 'react';
import ClinicalShell from '../../components/layout/ClinicalShell';
import { FileSpreadsheet, ShieldCheck } from 'lucide-react';

const BILLING_LEDGER = [
  {
    id: 'AUD-2026-01',
    patient: 'Robert Johnson (MRN-2026-8410)',
    rxCost: '$24.00',
    labCost: '$45.00',
    total: '$69.00',
    status: 'Unpaid',
    auditAction: 'CBC Lab Upload + Amoxicillin Validation',
  },
  {
    id: 'AUD-2026-02',
    patient: 'Emily Davis (MRN-2026-8415)',
    rxCost: '$38.50',
    labCost: '$120.00',
    total: '$158.50',
    status: 'Paid',
    auditAction: 'HIPAA Chart Access & Rx Verification',
  },
  {
    id: 'AUD-2026-03',
    patient: 'Michael Brown (MRN-2026-8422)',
    rxCost: '$18.00',
    labCost: '$85.00',
    total: '$103.00',
    status: 'Paid',
    auditAction: 'FHIR R4 Outpatient Consult Sync',
  },
];

export default function AuditorDashboard() {
  const [filter, setFilter] = useState('ALL');

  const filtered = BILLING_LEDGER.filter((row) =>
    filter === 'ALL' ? true : row.status.toUpperCase() === filter
  );

  const navItems = [
    { id: 'audit', label: 'Compliance & Billing Audit', icon: ShieldCheck, badge: 230 },
  ];

  return (
    <ClinicalShell
      roleTitle="Compliance Auditor Portal"
      badgeText="Audrey Grant · HIPAA & FHIR Governance"
      navItems={navItems}
      activeTab="audit"
    >
      {/* 4 KPI Cards matching Video 0:37 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-bold uppercase text-slate-400">Total Audits</p>
          <p className="text-3xl font-black text-slate-900 mt-2">12</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-bold uppercase text-slate-400">Total Billing Revenue</p>
          <p className="text-3xl font-black text-emerald-600 mt-2">$6,724.80</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-bold uppercase text-slate-400">Pending Payments</p>
          <p className="text-3xl font-black text-amber-600 mt-2">$45.00</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-bold uppercase text-slate-400">System Audit Logs</p>
          <p className="text-3xl font-black text-[#1D5CE5] mt-2">230</p>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-extrabold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-[#1D5CE5]" />
            HIPAA Audit Trail &amp; Consolidated Billing Ledger
          </h2>
          <div className="flex gap-2">
            {['ALL', 'PAID', 'UNPAID'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  filter === f
                    ? 'bg-[#1D5CE5] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-5">Audit ID</th>
                <th className="py-3.5 px-5">Patient</th>
                <th className="py-3.5 px-5">Verified Event</th>
                <th className="py-3.5 px-5">Rx Cost</th>
                <th className="py-3.5 px-5">Lab Cost</th>
                <th className="py-3.5 px-5">Total Bill</th>
                <th className="py-3.5 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-4 px-5 font-black text-[#1D5CE5]">{row.id}</td>
                  <td className="py-4 px-5 font-bold text-slate-900">{row.patient}</td>
                  <td className="py-4 px-5 text-slate-600 text-xs">{row.auditAction}</td>
                  <td className="py-4 px-5">{row.rxCost}</td>
                  <td className="py-4 px-5">{row.labCost}</td>
                  <td className="py-4 px-5 font-extrabold text-slate-900">{row.total}</td>
                  <td className="py-4 px-5">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        row.status === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ClinicalShell>
  );
}