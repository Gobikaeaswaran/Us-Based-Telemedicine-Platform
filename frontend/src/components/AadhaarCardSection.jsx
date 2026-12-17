import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  Eye,
  FileText,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  deletePatientAadhaarCard,
  savePatientAadhaarCard,
  validateAadhaarFile,
} from '../utils/patientRecordsStore';
import { createPhotocopyPdfBlob, downloadAadhaarPdf } from '../utils/pdfDownload';

const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC',
];

const AadhaarCardSection = ({
  aadhaarDoc,
  userId,
  patientName = 'Patient',
  patientId = 'PAT-VERIFIED',
  onAadhaarChanged,
}) => {
  const frontInputRef = useRef(null);
  const backInputRef = useRef(null);

  const [formOpen, setFormOpen] = useState(false);
  const [holderName, setHolderName] = useState(patientName);
  const [idType, setIdType] = useState("Driver's License");
  const [issuingState, setIssuingState] = useState('TX');
  const [idNumber, setIdNumber] = useState('');
  const [frontFile, setFrontFile] = useState(null);
  const [backFile, setBackFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewPdfUrl, setPreviewPdfUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (previewPdfUrl && previewPdfUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewPdfUrl);
      }
    };
  }, [previewPdfUrl]);

  const openForm = (isReplace = false) => {
    setErrorMsg('');
    setSuccessMsg('');
    setHolderName((isReplace && aadhaarDoc?.holder_name) || patientName || '');
    setIdType((isReplace && aadhaarDoc?.id_type) || "Driver's License");
    setIssuingState((isReplace && aadhaarDoc?.issuing_state) || 'TX');
    setIdNumber('');
    setFrontFile(null);
    setBackFile(null);
    setFormOpen(true);
  };

  const handleFilePick = (file, side = 'front') => {
    if (!file) return;
    const validation = validateAadhaarFile(file);
    if (!validation.valid) {
      setErrorMsg(validation.error);
      return;
    }
    setErrorMsg('');
    if (side === 'back') setBackFile(file);
    else setFrontFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!holderName.trim()) {
      setErrorMsg('Please enter your full legal name as shown on your Government Photo ID.');
      return;
    }

    const cleanId = idNumber.replace(/[^a-zA-Z0-9]/g, '');
    if (cleanId && cleanId.length < 4) {
      setErrorMsg('Please enter at least 4 characters of your ID number (or leave blank to keep existing).');
      return;
    }

    if (!aadhaarDoc && !frontFile) {
      setErrorMsg("Please upload your Driver's License or Government Photo ID photocopy.");
      return;
    }

    setSaving(true);
    try {
      await savePatientAadhaarCard(
        userId,
        {
          holder_name: holderName,
          aadhaar_number: cleanId,
          id_type: idType,
          issuing_state: issuingState,
          file: frontFile,
          back_file: backFile,
          patientName,
        },
        aadhaarDoc
      );
      setFormOpen(false);
      setSuccessMsg(
        aadhaarDoc
          ? 'Government Photo ID updated and stored securely in PDF format.'
          : 'Government Photo ID uploaded and converted to PDF format.'
      );
      onAadhaarChanged?.();
      window.setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not save Government Photo ID.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!window.confirm('Remove your uploaded Government Photo ID / Driver\'s License?')) return;
    deletePatientAadhaarCard(userId);
    setSuccessMsg('Government Photo ID removed.');
    onAadhaarChanged?.();
    window.setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleOpenPdfPreview = async () => {
    if (!aadhaarDoc) return;
    setPreviewModalOpen(true);
    setPreviewLoading(true);

    if (previewPdfUrl && previewPdfUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewPdfUrl);
    }

    try {
      if (aadhaarDoc.mime_type === 'application/pdf' && aadhaarDoc.file_data_url?.startsWith('data:application/pdf')) {
        setPreviewPdfUrl(aadhaarDoc.file_data_url);
      } else {
        const images = [aadhaarDoc.file_data_url, aadhaarDoc.back_file_data_url].filter(
          (u) => typeof u === 'string' && u.startsWith('data:image/')
        );
        const blob = await createPhotocopyPdfBlob({
          title: 'TeleMedCare US - Government Photo ID Verification (PDF)',
          lines: [
            `Legal Name on ID: ${aadhaarDoc.holder_name || patientName}`,
            `Patient ID: ${patientId}`,
            `ID Type / State: ${aadhaarDoc.id_type || "Driver's License"} (${aadhaarDoc.issuing_state || 'US'})`,
            `ID Number: ${aadhaarDoc.aadhaar_masked || 'XXXX-XXXX'}`,
            `Original File: ${aadhaarDoc.original_filename || 'Photo ID'}`,
            `Generated On: ${new Date().toLocaleDateString('en-US')}`,
            '----------------------------------------------------------------------',
          ],
          images,
        });
        setPreviewPdfUrl(URL.createObjectURL(blob));
      }
    } finally {
      setPreviewLoading(false);
    }
  };

  const isPdfUpload = aadhaarDoc?.mime_type === 'application/pdf';
  const isImageUpload = aadhaarDoc?.file_data_url?.startsWith('data:image/');

  return (
    <div className="bg-white p-5 sm:p-6 rounded-3xl border border-[#E2E8F0] shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-[#0B4F6C] border border-indigo-200 flex items-center justify-center flex-shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Government Photo ID / Driver&apos;s License (HIPAA Identity)</h3>
              {aadhaarDoc && (
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>PDF Ready</span>
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Upload your US Driver&apos;s License, State Photo ID, or Passport for telehealth identity &amp; controlled-substance verification
            </p>
          </div>
        </div>

        {!formOpen && !aadhaarDoc && (
          <button
            type="button"
            onClick={() => openForm(false)}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-[#0F766E] hover:bg-[#0B4F6C] text-white rounded-xl text-xs font-bold shadow-xs transition-all self-start sm:self-auto"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Photo ID</span>
          </button>
        )}
      </div>

      {successMsg && (
        <div role="status" className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-semibold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!aadhaarDoc && !formOpen && (
        <div className="p-6 rounded-2xl border-2 border-dashed border-slate-200 bg-[#F8FAFC] text-center space-y-2">
          <FileText className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-700">No Government Photo ID uploaded yet</p>
          <p className="text-[11px] text-slate-500 max-w-md mx-auto">
            Upload your US Driver&apos;s License, State ID, or Passport (PDF, JPG, or PNG). Images are automatically packaged into a HIPAA-ready PDF.
          </p>
        </div>
      )}

      {aadhaarDoc && !formOpen && (
        <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-4">
            <div
              onClick={handleOpenPdfPreview}
              className="w-24 h-16 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center cursor-pointer hover:border-teal-400 transition-colors flex-shrink-0 shadow-2xs"
              title="Click to preview PDF"
            >
              {isImageUpload ? (
                <img
                  src={aadhaarDoc.file_data_url}
                  alt="Government Photo ID"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-1">
                  <FileText className="w-6 h-6 text-[#0B4F6C] mx-auto" />
                  <span className="text-[9px] font-black text-[#0B4F6C] uppercase">
                    {isPdfUpload ? 'PDF' : 'DOC'}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-900">{aadhaarDoc.holder_name}</span>
                <span className="px-2 py-0.5 rounded bg-teal-50 text-[#0B4F6C] border border-teal-200 text-[10px] font-bold">
                  {aadhaarDoc.id_type || "Driver's License"} • {aadhaarDoc.issuing_state || 'US'}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-mono font-bold tabular-nums">
                  {aadhaarDoc.aadhaar_masked || 'XXXX-XXXX'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600">
                File: <strong className="text-slate-800">{aadhaarDoc.original_filename}</strong>
                {aadhaarDoc.back_filename ? ` + ${aadhaarDoc.back_filename}` : ''}
              </p>
              <p className="text-[10px] text-slate-400 flex items-center space-x-1">
                <ShieldCheck className="w-3 h-3 text-[#0F766E]" />
                <span>
                  Updated {new Date(aadhaarDoc.updated_at).toLocaleDateString('en-US')} • Encrypted &amp; downloadable as PDF
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenPdfPreview}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-teal-300 hover:bg-teal-50 text-xs font-bold text-slate-700 transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>View PDF</span>
            </button>
            <button
              type="button"
              onClick={() => downloadAadhaarPdf(aadhaarDoc, { name: patientName, id: patientId })}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0B4F6C] text-white text-xs font-bold shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
            <button
              type="button"
              onClick={() => openForm(true)}
              className="inline-flex items-center space-x-1 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Replace</span>
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center space-x-1 px-3 py-2 rounded-xl bg-white border border-red-200 hover:bg-red-50 text-xs font-bold text-red-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      )}

      {formOpen && (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-teal-200 bg-teal-50/30 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                Legal Name on ID *
              </label>
              <input
                type="text"
                required
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="Full legal name as printed on ID"
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                ID Type
              </label>
              <select
                value={idType}
                onChange={(e) => setIdType(e.target.value)}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="Driver's License">US Driver&apos;s License</option>
                <option value="State Photo ID">State-Issued Photo ID</option>
                <option value="US Passport">US Passport / Passport Card</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                Issuing State
              </label>
              <select
                value={issuingState}
                onChange={(e) => setIssuingState(e.target.value)}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {US_STATES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                ID / License Number (Last 4 Stored Masked)
              </label>
              <div className="relative">
                <CreditCard className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  maxLength={18}
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder={aadhaarDoc ? 'Leave blank to keep existing' : 'e.g. DL-48291042'}
                  className="w-full pl-8 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold tracking-wider text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
              Upload Photo ID Front (PDF or Image) *
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const dropped = e.dataTransfer?.files?.[0];
                if (dropped) handleFilePick(dropped, 'front');
              }}
              onClick={() => frontInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-[#0F766E] bg-teal-50'
                  : 'border-slate-300 bg-white hover:border-teal-400'
              }`}
            >
              <input
                ref={frontInputRef}
                type="file"
                accept=".pdf,image/*"
                className="hidden"
                onChange={(e) => handleFilePick(e.target.files?.[0], 'front')}
              />
              <Upload className="w-6 h-6 text-[#0F766E] mx-auto mb-1" />
              <p className="text-xs font-bold text-slate-800">
                {frontFile ? `Selected: ${frontFile.name}` : "Click to upload or drag & drop Driver's License / Photo ID"}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Supports PDF, JPG, PNG, WEBP (converted to HIPAA PDF automatically)
              </p>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
              Back Side Photo (Optional — combined into same PDF)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={backInputRef}
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) => handleFilePick(e.target.files?.[0], 'back')}
              />
              <button
                type="button"
                onClick={() => backInputRef.current?.click()}
                className="px-3.5 py-2 bg-white border border-slate-200 hover:border-teal-400 rounded-xl text-xs font-bold text-slate-700 inline-flex items-center space-x-1.5"
              >
                <Upload className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>{backFile ? backFile.name : 'Choose Back Side Image (Optional)'}</span>
              </button>
              {backFile && (
                <button
                  type="button"
                  onClick={() => setBackFile(null)}
                  className="text-xs font-bold text-red-600 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setErrorMsg('');
              }}
              className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-sm"
            >
              {saving ? 'Converting & Saving PDF...' : 'Save Photo ID (PDF)'}
            </button>
          </div>
        </form>
      )}

      {previewModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewModalOpen(false);
          }}
        >
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            <div className="px-5 py-4 bg-[#0B4F6C] text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-teal-300" />
                <span className="text-sm font-bold">Government Photo ID — PDF Preview</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => downloadAadhaarPdf(aadhaarDoc, { name: patientName, id: patientId })}
                  className="px-3 py-1.5 bg-[#0F766E] hover:bg-teal-600 text-white rounded-xl text-xs font-bold flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewModalOpen(false)}
                  className="p-1.5 rounded-xl hover:bg-white/15"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 p-4 overflow-auto min-h-[480px] flex items-center justify-center">
              {previewLoading ? (
                <p className="text-xs font-semibold text-slate-500">Generating PDF preview...</p>
              ) : previewPdfUrl ? (
                <iframe
                  title="Government Photo ID PDF"
                  src={previewPdfUrl}
                  className="w-full h-[520px] rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <p className="text-xs text-slate-500">Could not render PDF preview. Click Download PDF above.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AadhaarCardSection;
