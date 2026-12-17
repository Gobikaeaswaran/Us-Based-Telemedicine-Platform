import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  Eye,
  FileText,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  deletePatientCmchisCard,
  fetchCmchisPreviewUrl,
  savePatientCmchisCard,
  validateReportFile,
} from '../utils/patientRecordsStore';

const US_INSURANCE_CARRIERS = [
  'Blue Cross Blue Shield',
  'UnitedHealthcare',
  'Aetna',
  'Cigna',
  'Medicare',
  'Medicaid',
  'Kaiser Permanente',
  'Humana',
  'Other Carrier',
];

const US_PLAN_TYPES = ['PPO', 'HMO', 'EPO', 'POS', 'Medicare', 'Medicaid'];

const parseCarrierAndPlan = (schemeName = '') => {
  const match = /^(.+?)\s*\(([^)]+)\)\s*$/.exec(String(schemeName || '').trim());
  if (match) {
    return { carrier: match[1].trim(), planType: match[2].trim() };
  }
  return { carrier: schemeName || 'Blue Cross Blue Shield', planType: 'PPO' };
};

const EN_FALLBACK = {
  cmchisSectionTitle: 'US Health Insurance Card',
  cmchisSectionSubtitle: 'PPO • HMO • Medicare • Medicaid coverage verification for telehealth co-pays',
  cmchisSchemeLabel: 'Insurance Provider',
  cmchisSchemeFull: 'PPO / HMO / Medicare / Medicaid Verification',
  cmchisNoCardTitle: 'No US Health Insurance Card uploaded',
  cmchisNoCardPatientHint: 'Upload your insurance card front/back (JPG, PNG, or PDF) to verify Member ID and Group Number for visits.',
  cmchisNoCardDoctorHint: 'This patient has not uploaded a US health insurance card yet.',
  cmchisUploadBtn: 'Upload Insurance Card',
  cmchisUpdateBtn: 'Update / Replace',
  cmchisRemoveBtn: 'Remove Card',
  cmchisViewBtn: 'View Full Card',
  cmchisCardholderField: 'Policyholder Name *',
  cmchisCardNumberField: 'Member ID *',
  cmchisCardNumberOptionalField: 'New Member ID (leave blank to keep existing)',
  cmchisFamilyCardField: 'Group Number (Optional)',
  cmchisExpiryField: 'Effective / Expiration Date (Optional)',
  cmchisFileField: 'Upload Insurance Card Image / PDF *',
  cmchisDropHint: 'Drag & drop your insurance card image or PDF here, or click to browse',
  cmchisDropFormats: 'Accepted formats: JPG, JPEG, PNG, PDF (max 10 MB)',
  cmchisMaskedCardLabel: 'Member ID',
  cmchisFamilyCardLabel: 'Group Number',
  cmchisUploadedOnLabel: 'Uploaded Date',
  cmchisExpiryLabel: 'Coverage Valid Thru',
  cmchisCardholderLabel: 'Policyholder Name',
  cmchisStatusPending: 'Pending Verification',
  cmchisStatusVerified: 'Verified Active',
  cmchisStatusRejected: 'Needs Re-upload',
  cmchisRejectionReasonLabel: 'Verification Note:',
  cmchisSaveBtn: 'Save Insurance Card',
  cmchisSaveUpdateBtn: 'Update Insurance Card',
  cmchisUploadSuccess: 'US health insurance card uploaded successfully. Pending billing verification.',
  cmchisUpdateSuccess: 'Insurance card details updated and submitted for verification.',
  cmchisDeleteSuccess: 'Health insurance card removed from your profile.',
  cmchisDeleteConfirm: 'Remove your uploaded US Health Insurance Card?',
  cmchisPdfLabel: 'PDF Insurance Card Uploaded',
  cmchisLoadingImage: 'Loading secure insurance card...',
  cancel: 'Cancel',
  close: 'Close',
};

const STATUS_BADGES = {
  verified: {
    cls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Icon: CheckCircle2,
    key: 'cmchisStatusVerified',
  },
  rejected: {
    cls: 'bg-red-100 text-red-800 border-red-200',
    Icon: XCircle,
    key: 'cmchisStatusRejected',
  },
  pending: {
    cls: 'bg-amber-100 text-amber-800 border-amber-200',
    Icon: Clock,
    key: 'cmchisStatusPending',
  },
};

const CMCHISCardSection = ({
  card,
  userId,
  token,
  patientName = '',
  onCardChanged,
  readOnly = false,
  t: translate,
}) => {
  const t = (key, params) => {
    const translated = translate ? translate(key, params) : null;
    if (translated && translated !== key) return translated;
    return EN_FALLBACK[key] || key;
  };

  const fileInputRef = useRef(null);
  const [formOpen, setFormOpen] = useState(false);
  const [insuranceProvider, setInsuranceProvider] = useState('Blue Cross Blue Shield');
  const [planType, setPlanType] = useState('PPO');
  const [cardholderName, setCardholderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [familyCardNumber, setFamilyCardNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [inlinePreview, setInlinePreview] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalPreview, setModalPreview] = useState(null);

  useEffect(() => {
    let active = true;
    let objectUrlToRevoke = null;

    if (!card) {
      setInlinePreview(null);
      return undefined;
    }

    fetchCmchisPreviewUrl(card, token).then((res) => {
      if (!active) {
        if (res?.revoke && res.url) URL.revokeObjectURL(res.url);
        return;
      }
      if (res?.revoke) objectUrlToRevoke = res.url;
      setInlinePreview(res);
    });

    return () => {
      active = false;
      if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
    };
  }, [card, token]);

  const openForm = (isReplace = false) => {
    setErrorMsg('');
    setSuccessMsg('');
    if (isReplace && card) {
      const parsed = parseCarrierAndPlan(card.scheme_name);
      setInsuranceProvider(parsed.carrier);
      setPlanType(parsed.planType);
      setCardholderName(card.cardholder_name || patientName || '');
      setCardNumber('');
      setFamilyCardNumber('');
      setExpiryDate(card.expiry_date || '');
    } else {
      setInsuranceProvider('Blue Cross Blue Shield');
      setPlanType('PPO');
      setCardholderName(patientName || '');
      setCardNumber('');
      setFamilyCardNumber('');
      setExpiryDate('');
    }
    setSelectedFile(null);
    setFormOpen(true);
  };

  const handleFilePick = (file) => {
    if (!file) return;
    const validation = validateReportFile(file);
    if (!validation.valid) {
      setErrorMsg(validation.error);
      return;
    }
    setErrorMsg('');
    setSelectedFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!cardholderName.trim()) {
      setErrorMsg('Please enter the policyholder name.');
      return;
    }
    if (!card && !cardNumber.trim()) {
      setErrorMsg('Please enter your Member ID.');
      return;
    }
    if (!card && !selectedFile) {
      setErrorMsg('Please upload your US health insurance card image (JPG, PNG) or PDF.');
      return;
    }

    const composedScheme = `${insuranceProvider} (${planType})`;

    setSaving(true);
    try {
      await savePatientCmchisCard(
        userId,
        token,
        {
          scheme_name: composedScheme,
          cardholder_name: cardholderName.trim(),
          card_number: cardNumber.trim() || undefined,
          family_card_number: familyCardNumber.trim() || undefined,
          expiry_date: expiryDate || undefined,
          file: selectedFile,
          patientName,
        },
        card
      );
      setFormOpen(false);
      setSelectedFile(null);
      setSuccessMsg(card ? t('cmchisUpdateSuccess') : t('cmchisUploadSuccess'));
      if (onCardChanged) await onCardChanged();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not save insurance card.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!card) return;
    if (typeof window !== 'undefined' && !window.confirm(t('cmchisDeleteConfirm'))) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await deletePatientCmchisCard(userId, token, patientName, card);
      setSuccessMsg(t('cmchisDeleteSuccess'));
      if (onCardChanged) await onCardChanged();
    } catch (err) {
      setErrorMsg(err?.message || 'Could not remove insurance card.');
    }
  };

  const handleOpenPreview = async () => {
    if (!card) return;
    setModalOpen(true);
    if (inlinePreview) {
      setModalPreview(inlinePreview);
      return;
    }
    const fetched = await fetchCmchisPreviewUrl(card, token);
    setModalPreview(fetched);
  };

  const closeModal = () => {
    if (modalPreview?.revoke && modalPreview.url && modalPreview.url !== inlinePreview?.url) {
      URL.revokeObjectURL(modalPreview.url);
    }
    setModalPreview(null);
    setModalOpen(false);
  };

  const statusMeta = STATUS_BADGES[(card?.verification_status || 'pending').toLowerCase()] || STATUS_BADGES.pending;
  const StatusIcon = statusMeta.Icon;
  const isPdf = card?.mime_type === 'application/pdf' || card?.original_filename?.toLowerCase().endsWith('.pdf');
  const parsedCardMeta = parseCarrierAndPlan(card?.scheme_name);

  return (
    <section
      aria-label={t('cmchisSectionTitle')}
      className="bg-white rounded-3xl border border-[#E2E8F0] shadow-xs p-5 sm:p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-[#0B4F6C] flex-shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 tracking-tight">{t('cmchisSectionTitle')}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{t('cmchisSectionSubtitle')}</p>
          </div>
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={() => (formOpen ? setFormOpen(false) : openForm(Boolean(card)))}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-[#0F766E] hover:bg-[#0B4F6C] text-white rounded-xl text-xs font-bold shadow-sm transition-all self-start sm:self-auto"
          >
            {formOpen ? <X className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
            <span>{formOpen ? t('cancel') : card ? t('cmchisUpdateBtn') : t('cmchisUploadBtn')}</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div role="status" className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Upload / Update Form */}
      {!readOnly && formOpen && (
        <form onSubmit={handleSubmit} className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('cmchisSchemeLabel')} *</label>
              <select
                value={insuranceProvider}
                onChange={(e) => setInsuranceProvider(e.target.value)}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              >
                {US_INSURANCE_CARRIERS.map((carrier) => (
                  <option key={carrier} value={carrier}>{carrier}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Plan Type *</label>
              <select
                value={planType}
                onChange={(e) => setPlanType(e.target.value)}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              >
                {US_PLAN_TYPES.map((pt) => (
                  <option key={pt} value={pt}>{pt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('cmchisCardholderField')}</label>
              <input
                type="text"
                required
                value={cardholderName}
                onChange={(e) => setCardholderName(e.target.value)}
                placeholder="e.g. Alex Rivera"
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                {card ? t('cmchisCardNumberOptionalField') : t('cmchisCardNumberField')}
              </label>
              <input
                type="text"
                required={!card}
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder={card ? card.card_number_masked : 'e.g. XWZ982341012'}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 tabular-nums"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('cmchisFamilyCardField')}</label>
              <input
                type="text"
                value={familyCardNumber}
                onChange={(e) => setFamilyCardNumber(e.target.value)}
                placeholder={card?.family_card_number_masked || 'e.g. GRP-440219'}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 tabular-nums"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">{t('cmchisExpiryField')}</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">{t('cmchisFileField')}</label>
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files?.[0]) handleFilePick(e.dataTransfer.files[0]);
              }}
              className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
                dragActive ? 'border-[#0F766E] bg-teal-50' : 'border-slate-300 bg-white hover:border-teal-400'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) handleFilePick(e.target.files[0]);
                }}
              />
              <Upload className="w-6 h-6 text-[#0F766E] mx-auto mb-1.5" />
              <p className="text-xs font-bold text-slate-800">
                {selectedFile ? selectedFile.name : t('cmchisDropHint')}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{t('cmchisDropFormats')}</p>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-1">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold shadow-sm"
            >
              {saving ? 'Saving...' : card ? t('cmchisSaveUpdateBtn') : t('cmchisSaveBtn')}
            </button>
          </div>
        </form>
      )}

      {/* Card Preview or Empty State */}
      {!card ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC] p-8 text-center space-y-2">
          <CreditCard className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">{t('cmchisNoCardTitle')}</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {readOnly ? t('cmchisNoCardDoctorHint') : t('cmchisNoCardPatientHint')}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-white via-teal-50/30 to-slate-50 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#0B4F6C] text-white flex items-center justify-center font-black text-xs">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-black text-slate-900 tracking-wide">
                    {parsedCardMeta.carrier}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-[#0B4F6C] text-[10px] font-bold">
                    {parsedCardMeta.planType}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500">{t('cmchisSchemeFull')}</span>
              </div>
            </div>

            <span className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full border text-[11px] font-bold ${statusMeta.cls}`}>
              <StatusIcon className="w-3.5 h-3.5" />
              <span>{t(statusMeta.key)}</span>
            </span>
          </div>

          {card.verification_status === 'rejected' && card.rejection_reason && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              <strong className="font-bold">{t('cmchisRejectionReasonLabel')}</strong> {card.rejection_reason}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5">
              <div
                onClick={handleOpenPreview}
                className="group relative rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs cursor-pointer aspect-[16/10] flex items-center justify-center"
              >
                {isPdf ? (
                  <div className="p-4 text-center space-y-1.5">
                    <FileText className="w-10 h-10 text-red-600 mx-auto" />
                    <p className="text-xs font-bold text-slate-800">{t('cmchisPdfLabel')}</p>
                    <p className="text-[10px] text-slate-400 truncate max-w-[180px] mx-auto">{card.original_filename}</p>
                  </div>
                ) : inlinePreview?.url ? (
                  <img
                    src={inlinePreview.url}
                    alt={`${card.scheme_name || 'Insurance'} card for ${card.cardholder_name}`}
                    className="w-full h-full object-contain bg-slate-100"
                  />
                ) : (
                  <div className="p-4 text-center text-xs text-slate-400">{t('cmchisLoadingImage')}</div>
                )}
                <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/20 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <span className="px-3 py-1.5 rounded-xl bg-white/95 text-slate-900 text-[11px] font-bold shadow flex items-center space-x-1">
                    <Eye className="w-3.5 h-3.5" />
                    <span>{t('cmchisViewBtn')}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="md:col-span-7 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('cmchisCardholderLabel')}</span>
                  <span className="font-bold text-slate-900 text-sm">{card.cardholder_name}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('cmchisMaskedCardLabel')}</span>
                  <span className="font-mono font-bold text-[#0B4F6C] text-sm tabular-nums">{card.card_number_masked}</span>
                </div>
                {card.family_card_number_masked && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('cmchisFamilyCardLabel')}</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">{card.family_card_number_masked}</span>
                  </div>
                )}
                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('cmchisUploadedOnLabel')}</span>
                  <span className="font-semibold text-slate-700 flex items-center space-x-1 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{new Date(card.updated_at || card.created_at).toLocaleDateString('en-US')}</span>
                  </span>
                </div>
                {card.expiry_date && (
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">{t('cmchisExpiryLabel')}</span>
                    <span className="font-semibold text-slate-700 tabular-nums">{card.expiry_date}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleOpenPreview}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-teal-300 hover:bg-teal-50 text-slate-800 text-xs font-bold flex items-center space-x-1.5"
                >
                  <Eye className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>{t('cmchisViewBtn')}</span>
                </button>
                {!readOnly && (
                  <>
                    <button
                      type="button"
                      onClick={() => openForm(true)}
                      className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-teal-300 hover:bg-teal-50 text-slate-800 text-xs font-bold flex items-center space-x-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#0F766E]" />
                      <span>{t('cmchisUpdateBtn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-red-300 hover:bg-red-50 text-red-600 text-xs font-bold flex items-center space-x-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('cmchisRemoveBtn')}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-Size Card Preview Modal */}
      {modalOpen && card && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[88vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            <div className="px-6 py-4 bg-[#0B4F6C] text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">{card.scheme_name || 'US Health Insurance'} — {card.cardholder_name}</h3>
                <p className="text-[11px] text-teal-200 tabular-nums">{card.card_number_masked} • {t(statusMeta.key)}</p>
              </div>
              <button type="button" onClick={closeModal} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-5 bg-slate-100 flex items-center justify-center">
              {modalPreview?.url ? (
                isPdf ? (
                  <iframe
                    src={modalPreview.url}
                    title="US Health Insurance Card PDF"
                    className="w-full h-[65vh] rounded-xl border border-slate-200 bg-white"
                  />
                ) : (
                  <img
                    src={modalPreview.url}
                    alt={`Uploaded insurance card for ${card.cardholder_name}`}
                    className="max-w-full max-h-[65vh] rounded-xl object-contain shadow-md bg-white"
                  />
                )
              ) : (
                <p className="text-xs text-slate-500">{t('cmchisLoadingImage')}</p>
              )}
            </div>
            <div className="px-6 py-3 bg-white border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default CMCHISCardSection;
