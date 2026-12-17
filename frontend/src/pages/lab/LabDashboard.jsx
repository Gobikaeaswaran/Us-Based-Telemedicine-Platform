import React, { useEffect, useState } from 'react';
import ClinicalShell from '../../components/layout/ClinicalShell';
import api from '../../services/api';
import {
  CheckCircle2,
  FileUp,
  FlaskConical,
  LayoutDashboard,
  Trash2,
} from 'lucide-react';

const INITIAL_REPORTS = [
  {
    id: 'LAB-901',
    patient: 'Robert Johnson (MRN-2026-8410)',
    title: 'Complete Blood Count (CBC)',
    category: 'Blood Test',
    fee: '$45.00',
    feeNum: 45,
    waiver: 'Standard Billing',
    date: 'Dec 16, 2026',
  },
];

export default function LabDashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState('upload');
  const [reports, setReports] = useState(INITIAL_REPORTS);
  const [form, setForm] = useState({
    patient: 'Robert Johnson (MRN-2026-8410)',
    title: 'Comprehensive Metabolic Panel (CMP)',
    category: 'Blood Test',
    fee: '45.00',
    waiver: 'Standard Billing',
    fileName: '',
  });
  const [toast, setToast] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/clinical/labs')
      .then((res) => {
        if (!active || !Array.isArray(res.data) || res.data.length === 0) return;
        const mapped = res.data.map((r) => ({
          id: r.id,
          patient: `${r.patient_name} (${r.mrn})`,
          title: r.report_title,
          category:
            r.category === 'radiology'
              ? 'Radiology'
              : r.category === 'pathology'
                ? 'Pathology'
                : 'Blood Test',
          fee: `$${Number(r.fee_amount || 0).toFixed(2)}`,
          feeNum: Number(r.fee_amount || 0),
          waiver: r.waiver_applied ? 'Free Voucher Applied' : 'Standard Billing',
          date: new Date(r.created_at).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
        }));
        setReports(mapped);
      })
      .catch(() => {
        // Keep INITIAL_REPORTS when offline
      });
    return () => {
      active = false;
    };
  }, []);

  const showNotice = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const numericFee =
      form.waiver === 'Free Voucher Applied' ? 0 : Number(form.fee || 0);
    const formattedFee = `$${numericFee.toFixed(2)}`;

    const mrnMatch = form.patient.match(/\(([^)]+)\)/);
    const mrn = mrnMatch ? mrnMatch[1] : 'MRN-2026-8410';
    const patientName = form.patient.replace(/\s*\([^)]+\)/, '').trim();
    const categoryKey =
      form.category === 'Radiology'
        ? 'radiology'
        : form.category === 'Pathology'
          ? 'pathology'
          : 'blood_test';

    let createdId = `LAB-${900 + reports.length + 1}`;
    try {
      const res = await api.post('/clinical/labs', {
        patient_name: patientName,
        mrn,
        report_title: form.title,
        category: categoryKey,
        fee_amount: numericFee,
        waiver_applied: form.waiver === 'Free Voucher Applied',
      });
      if (res.data?.id) createdId = res.data.id;
    } catch {
      // Offline demo fallback
    }

    const created = {
      id: createdId,
      patient: form.patient,
      title: form.title,
      category: form.category,
      fee: formattedFee,
      feeNum: numericFee,
      waiver: form.waiver,
      date: 'Dec 16, 2026',
    };

    setReports((prev) => [created, ...prev]);
    showNotice(
      `Diagnostic report "${created.title}" uploaded and synced to physician & patient chart.`
    );
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/clinical/labs/${id}`);
    } catch {
      // Offline demo fallback
    }
    setReports((prev) => prev.filter((r) => r.id !== id));
    showNotice(`Report ${id} removed.`);
  };

  const totalBilling = reports.reduce(
    (sum, r) => sum + (typeof r.feeNum === 'number' ? r.feeNum : 0),
    0
  );

  const navItems = [
    { id: 'upload', label: 'Upload Reports', icon: FileUp },
    {
      id: 'overview',
      label: 'Lab Overview & Billing',
      icon: LayoutDashboard,
      badge: reports.length,
    },
  ];

  return (
    <ClinicalShell
      roleTitle="Diagnostic Lab Portal"
      badgeText="Dr. Maya Lin, MLS · Pathology & Labs"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={onLogout}
    >
      {toast && (
        <div className="mb-6 rounded-2xl bg-emerald-600 text-white px-5 py-3.5 text-sm font-bold flex items-center gap-2 shadow-md">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-bold uppercase text-slate-400">Total Tests</p>
          <p className="text-3xl font-black text-slate-900 mt-2">{reports.length}</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-bold uppercase text-slate-400">Blood Tests</p>
          <p className="text-3xl font-black text-[#1D5CE5] mt-2">
            {reports.filter((r) => r.category === 'Blood Test').length}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-bold uppercase text-slate-400">
            Radiology &amp; Other
          </p>
          <p className="text-3xl font-black text-slate-900 mt-2">
            {reports.filter((r) => r.category !== 'Blood Test').length}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-bold uppercase text-slate-400">Total Lab Billing</p>
          <p className="text-3xl font-black text-emerald-600 mt-2">
            ${totalBilling.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Upload Form */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 shadow-2xs">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-[#1D5CE5]" /> Upload Diagnostic Report
          </h2>
          <form onSubmit={handleUpload} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Select Patient
              </label>
              <select
                value={form.patient}
                onChange={(e) => setForm({ ...form, patient: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D5CE5]"
              >
                <option>Robert Johnson (MRN-2026-8410)</option>
                <option>Emily Davis (MRN-2026-8415)</option>
                <option>Michael Brown (MRN-2026-8422)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Report Title
              </label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D5CE5]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Test Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D5CE5]"
                >
                  <option>Blood Test</option>
                  <option>Radiology</option>
                  <option>Pathology</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Report Fee ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={form.fee}
                  onChange={(e) => setForm({ ...form, fee: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D5CE5]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Voucher / Waiver
              </label>
              <select
                value={form.waiver}
                onChange={(e) => setForm({ ...form, waiver: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D5CE5]"
              >
                <option>Standard Billing</option>
                <option>Free Voucher Applied</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Attach Lab Report / DICOM File
              </label>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.dcm"
                onChange={(e) =>
                  setForm({ ...form, fileName: e.target.files?.[0]?.name || '' })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#1D5CE5] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
              />
              {form.fileName && (
                <p className="text-[11px] text-slate-500 mt-1">Selected: {form.fileName}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#1D5CE5] py-3 text-sm font-bold text-white hover:bg-blue-700 transition"
            >
              Upload &amp; Sync to Patient Chart
            </button>
          </form>
        </div>

        {/* Uploaded Reports Table */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-extrabold text-slate-900">Uploaded Diagnostic Reports</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <span className="text-xs font-black text-[#1D5CE5]">
                    {rep.id} · {rep.category}
                  </span>
                  <p className="font-bold text-slate-900">{rep.title}</p>
                  <p className="text-xs text-slate-500">
                    {rep.patient} · {rep.date} · {rep.waiver}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-extrabold text-slate-900">
                    {rep.fee}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(rep.id)}
                    className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                    title="Delete report"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ClinicalShell>
  );
}