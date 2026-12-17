import React, { useState } from 'react';
import ClinicalShell from '../../components/layout/ClinicalShell';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  LayoutDashboard,
  Plus,
  UserPlus,
} from 'lucide-react';

const INITIAL_QUEUE = [
  {
    id: 'TRG-101',
    mrn: 'MRN-2026-8410',
    patient: 'Robert Johnson',
    ageGender: '54y / Male',
    complaint: 'Acute chest tightness & shortness of breath',
    vitals: 'BP 158/96 · HR 104 bpm · SpO2 94%',
    acuity: 'CRITICAL',
    status: 'Awaiting Physician',
    time: '4 mins ago',
  },
  {
    id: 'TRG-102',
    mrn: 'MRN-2026-8415',
    patient: 'Emily Davis',
    ageGender: '31y / Female',
    complaint: 'High fever (102.8°F) & persistent migraine',
    vitals: 'BP 118/76 · HR 88 bpm · SpO2 98%',
    acuity: 'URGENT',
    status: 'Vitals Recorded',
    time: '12 mins ago',
  },
  {
    id: 'TRG-103',
    mrn: 'MRN-2026-8422',
    patient: 'Michael Brown',
    ageGender: '42y / Male',
    complaint: 'Follow-up hypertension & medication refill',
    vitals: 'BP 128/82 · HR 74 bpm · SpO2 99%',
    acuity: 'NORMAL',
    status: 'Ready for Consult',
    time: '25 mins ago',
  },
];

export default function NurseDashboard({ defaultTab = 'overview' }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [queue, setQueue] = useState(INITIAL_QUEUE);
  const [kioskForm, setKioskForm] = useState({
    patientName: '',
    mrn: '',
    complaint: '',
    acuity: 'NORMAL',
    bp: '120/80',
    hr: '72',
  });
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleKioskCheckIn = (e) => {
    e.preventDefault();
    const newEntry = {
      id: `TRG-${100 + queue.length + 1}`,
      mrn: kioskForm.mrn || `MRN-2026-${Math.floor(8500 + Math.random() * 900)}`,
      patient: kioskForm.patientName,
      ageGender: 'Walk-In / Self-Check-In',
      complaint: kioskForm.complaint,
      vitals: `BP ${kioskForm.bp} · HR ${kioskForm.hr} bpm · SpO2 98%`,
      acuity: kioskForm.acuity,
      status: 'Checked In · Triage Ready',
      time: 'Just now',
    };
    setQueue([newEntry, ...queue]);
    setKioskForm({ patientName: '', mrn: '', complaint: '', acuity: 'NORMAL', bp: '120/80', hr: '72' });
    setActiveTab('overview');
    showToast(`Patient ${newEntry.patient} checked in and added to Triage Queue.`);
  };

  const escalatePatient = (id) => {
    setQueue((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, acuity: 'CRITICAL', status: 'Escalated to MD' } : item
      )
    );
    showToast(`Case ${id} escalated to CRITICAL priority.`);
  };

  const navItems = [
    { id: 'overview', label: 'Overview & Triage', icon: LayoutDashboard, badge: queue.length },
    { id: 'kiosk', label: 'Patient Check-In Kiosk', icon: UserPlus },
    { id: 'records', label: 'View Intake Records', icon: FileText },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: 3 },
  ];

  return (
    <ClinicalShell
      roleTitle="Triage Nurse Portal"
      badgeText="Marcus Vance, RN · Triage Desk"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {toast && (
        <div className="mb-6 rounded-2xl bg-emerald-600 text-white px-5 py-3.5 text-sm font-bold flex items-center justify-between shadow-md">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" /> {toast}
          </span>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900">Nurse Triage &amp; Dispatch Hub</h1>
              <p className="text-sm text-slate-500">Real-time patient intake, vitals capture, and emergency escalation.</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('kiosk')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D5CE5] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition"
            >
              <Plus className="h-4 w-4" /> New Patient Check-In
            </button>
          </div>

          {/* 4 KPI Cards matching Video 0:05 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Active Triage', value: queue.length + 8, sub: 'Live queue', color: 'text-[#1D5CE5]' },
              { label: 'Urgent & Stat', value: 9, sub: 'Immediate review', color: 'text-red-600' },
              { label: 'Scheduled Today', value: 13, sub: 'Outpatient visits', color: 'text-slate-900' },
              { label: 'Patient Reports', value: 41, sub: 'Synced via FHIR R4', color: 'text-emerald-600' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{stat.label}</p>
                <p className={`text-3xl font-black mt-2 ${stat.color}`}>{stat.value}</p>
                <p className="text-xs text-slate-500 mt-1">{stat.sub}</p>
              </div>
            ))}
          </div>

          {/* Live Triage Queue Table */}
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-extrabold text-slate-900 flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#1D5CE5]" />
                Nurse Triage &amp; Dispatch Queue
              </h2>
              <span className="text-xs font-semibold text-slate-500">Auto-synced with Physician Portal</span>
            </div>
            <div className="divide-y divide-slate-100">
              {queue.map((item) => (
                <div key={item.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black text-[#1D5CE5]">{item.mrn}</span>
                      <span className="font-bold text-slate-900">{item.patient}</span>
                      <span className="text-xs text-slate-400">({item.ageGender})</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                          item.acuity === 'CRITICAL'
                            ? 'bg-red-100 text-red-700'
                            : item.acuity === 'URGENT'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-50 text-[#1D5CE5]'
                        }`}
                      >
                        {item.acuity}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 font-medium">{item.complaint}</p>
                    <p className="text-xs text-slate-500">{item.vitals} · {item.time}</p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700">
                      {item.status}
                    </span>
                    {item.acuity !== 'CRITICAL' && (
                      <button
                        type="button"
                        onClick={() => escalatePatient(item.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" /> Escalate
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'kiosk' && (
        <div className="max-w-2xl mx-auto rounded-3xl bg-white border border-slate-200 p-8 shadow-sm">
          <span className="inline-block rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-bold text-[#1D5CE5]">
            Step 1: Patient Identity &amp; Vitals Intake
          </span>
          <h2 className="text-2xl font-black text-slate-900 mt-3">Patient Check-In Kiosk</h2>
          <p className="text-sm text-slate-500 mt-1">
            Register walk-in or scheduled patients directly into the HL7 FHIR R4 Triage Queue.
          </p>

          <form onSubmit={handleKioskCheckIn} className="mt-6 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Patient Full Name</label>
                <input
                  required
                  value={kioskForm.patientName}
                  onChange={(e) => setKioskForm({ ...kioskForm, patientName: e.target.value })}
                  placeholder="e.g. Robert Johnson"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D5CE5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">MRN (Optional)</label>
                <input
                  value={kioskForm.mrn}
                  onChange={(e) => setKioskForm({ ...kioskForm, mrn: e.target.value })}
                  placeholder="MRN-2026-8410"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D5CE5]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Chief Complaint / Symptoms</label>
              <textarea
                required
                rows={3}
                value={kioskForm.complaint}
                onChange={(e) => setKioskForm({ ...kioskForm, complaint: e.target.value })}
                placeholder="Describe symptoms, duration, and pain level..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D5CE5]"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Acuity Level</label>
                <select
                  value={kioskForm.acuity}
                  onChange={(e) => setKioskForm({ ...kioskForm, acuity: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D5CE5]"
                >
                  <option value="NORMAL">Normal Acuity</option>
                  <option value="URGENT">Urgent</option>
                  <option value="CRITICAL">Critical / Emergency</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Blood Pressure</label>
                <input
                  value={kioskForm.bp}
                  onChange={(e) => setKioskForm({ ...kioskForm, bp: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D5CE5]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Heart Rate (bpm)</label>
                <input
                  value={kioskForm.hr}
                  onChange={(e) => setKioskForm({ ...kioskForm, hr: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D5CE5]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#1D5CE5] py-3 text-sm font-bold text-white hover:bg-blue-700 transition"
            >
              Complete Check-In &amp; Route to Triage
            </button>
          </form>
        </div>
      )}

      {(activeTab === 'records' || activeTab === 'notifications') && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-[#1D5CE5]" />
            {activeTab === 'records' ? 'Recent Intake & Vitals Records' : 'Live Triage & Clinical Alerts'}
          </h2>
          {queue.map((q) => (
            <div key={q.id} className="rounded-xl border border-slate-200 p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">{q.patient} · {q.mrn}</p>
                <p className="text-xs text-slate-500 mt-0.5">{q.complaint} — {q.vitals}</p>
              </div>
              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {q.time}
              </span>
            </div>
          ))}
        </div>
      )}
    </ClinicalShell>
  );
}