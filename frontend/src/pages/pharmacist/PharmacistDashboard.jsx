import React, { useState } from 'react';
import ClinicalShell from '../../components/layout/ClinicalShell';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  LayoutDashboard,
  Package,
  Pill,
} from 'lucide-react';

const INITIAL_RX = [
  {
    rxId: 'RX-2026-0830',
    patient: 'Robert Johnson',
    mrn: 'MRN-2026-8410',
    medication: 'Amoxicillin 500mg Capsule',
    dosage: '1 capsule every 8 hours for 7 days',
    doctor: 'Dr. Priya Sharma, MD',
    fee: '$24.00',
    status: 'Needs Verification',
  },
  {
    rxId: 'RX-2026-0829',
    patient: 'Emily Davis',
    mrn: 'MRN-2026-8415',
    medication: 'Sumatriptan 50mg Tablet',
    dosage: '1 tablet at onset of migraine',
    doctor: 'Dr. Arjun Verma, MD',
    fee: '$38.50',
    status: 'Validated & Approved',
  },
  {
    rxId: 'RX-2026-0828',
    patient: 'Michael Brown',
    mrn: 'MRN-2026-8422',
    medication: 'Lisinopril 10mg Tablet',
    dosage: '1 tablet once daily in the morning',
    doctor: 'Dr. Priya Sharma, MD',
    fee: '$18.00',
    status: 'Validated & Approved',
  },
];

export default function PharmacistDashboard() {
  const [activeTab, setActiveTab] = useState('queue');
  const [prescriptions, setPrescriptions] = useState(INITIAL_RX);
  const [toast, setToast] = useState('');

  const validateRx = (rxId) => {
    setPrescriptions((prev) =>
      prev.map((rx) =>
        rx.rxId === rxId ? { ...rx, status: 'Validated & Approved' } : rx
      )
    );
    setToast(`Refill Validated: ${rxId} approved and synced to patient chart.`);
    setTimeout(() => setToast(''), 3500);
  };

  const downloadSlip = (rx) => {
    const content = `HEALTHCONNECT VERIFIED PRESCRIPTION SLIP\nRx ID: ${rx.rxId}\nPatient: ${rx.patient} (${rx.mrn})\nMedication: ${rx.medication}\nSig: ${rx.dosage}\nPrescriber: ${rx.doctor}\nVerified By: David Patel, PharmD\nStatus: ${rx.status}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rx.rxId}-Verified-Slip.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems = [
    { id: 'queue', label: 'Refill & Rx Validation', icon: Pill, badge: prescriptions.length },
    { id: 'inventory', label: 'Stocks & Thresholds', icon: Package, badge: 12 },
    { id: 'overview', label: 'Pharmacy Analytics', icon: LayoutDashboard },
  ];

  return (
    <ClinicalShell
      roleTitle="Chief Pharmacist Portal"
      badgeText="David Patel, PharmD · Dispensary"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {toast && (
        <div className="mb-6 rounded-2xl bg-emerald-600 text-white px-5 py-3.5 text-sm font-bold flex items-center gap-2 shadow-md">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* 4 KPI Cards matching Video 0:09 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Received', value: '29', sub: 'Incoming e-Rx' },
          { label: 'Total Validated', value: '29', sub: '100% Fulfilled' },
          { label: 'Customer Paid', value: '28', sub: '1 awaiting pickup' },
          { label: 'Low Stock Alerts', value: '12', sub: 'Reorder threshold' },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{card.label}</p>
            <p className="text-3xl font-black text-slate-900 mt-2">{card.value}</p>
            <p className="text-xs text-[#1D5CE5] font-semibold mt-1">{card.sub}</p>
          </div>
        ))}
      </div>

      {activeTab !== 'inventory' ? (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-extrabold text-slate-900">E-Prescriptions &amp; Refill Validation Queue</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Rx ID</th>
                  <th className="py-3.5 px-5">Patient</th>
                  <th className="py-3.5 px-5">Medication &amp; Dosage</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {prescriptions.map((rx) => (
                  <tr key={rx.rxId} className="hover:bg-slate-50/70">
                    <td className="py-4 px-5 font-black text-[#1D5CE5]">{rx.rxId}</td>
                    <td className="py-4 px-5">
                      <p className="font-bold text-slate-900">{rx.patient}</p>
                      <p className="text-xs text-slate-500">{rx.mrn}</p>
                    </td>
                    <td className="py-4 px-5">
                      <p className="font-semibold text-slate-800">{rx.medication}</p>
                      <p className="text-xs text-slate-500">{rx.dosage}</p>
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                          rx.status === 'Validated & Approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {rx.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right space-x-2">
                      {rx.status !== 'Validated & Approved' && (
                        <button
                          type="button"
                          onClick={() => validateRx(rx.rxId)}
                          className="rounded-xl bg-[#1D5CE5] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                        >
                          Validate &amp; Approve
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => downloadSlip(rx)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" /> Rx Slip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
          <h2 className="font-extrabold text-slate-900 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-500" /> Low-Stock Dispensary Thresholds
          </h2>
          {[
            { name: 'Amoxicillin 500mg Capsules', stock: '18 boxes', threshold: '25 boxes' },
            { name: 'Insulin Glargine 100U/mL', stock: '9 vials', threshold: '15 vials' },
            { name: 'Albuterol Sulfate Inhaler', stock: '11 units', threshold: '20 units' },
          ].map((item) => (
            <div key={item.name} className="flex items-center justify-between p-4 rounded-xl border border-slate-200">
              <div>
                <p className="font-bold text-slate-900 text-sm">{item.name}</p>
                <p className="text-xs text-slate-500">Minimum threshold: {item.threshold}</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
                Remaining: {item.stock}
              </span>
            </div>
          ))}
        </div>
      )}
    </ClinicalShell>
  );
}