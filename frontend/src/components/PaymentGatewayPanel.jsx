import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Lock,
  Receipt,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { downloadPaymentReceiptPdf } from '../utils/pdfDownload';

const detectCardBrand = (digits) => {
  if (!digits) return 'CARD';
  if (/^4/.test(digits)) return 'VISA';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^6(?:011|5)/.test(digits)) return 'Discover';
  return 'CARD';
};

const formatCardNumber = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
};

const formatExpiry = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

const PaymentGatewayPanel = ({
  doctorName,
  speciality,
  consultMode = 'Video',
  bookingDate,
  slotLabel,
  fee,
  patientName = 'Patient',
  patientId = 'PAT-VERIFIED',
  paymentMethod = 'card',
  onChangePaymentMethod,
  onConfirmBooking,
  onCancel,
  onFinishToAppointments,
  finishButtonLabel = 'View My Appointments',
}) => {
  const [cardType, setCardType] = useState('Credit / Debit');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState(() => (patientName || '').toUpperCase());
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [billingZip, setBillingZip] = useState('78701');
  const [saveCard, setSaveCard] = useState(true);

  const [insuranceCarrier, setInsuranceCarrier] = useState('Blue Cross Blue Shield (PPO)');
  const [memberId, setMemberId] = useState('BCBS-8841-9920');
  const [copayAmount, setCopayAmount] = useState(() => Math.min(25, Number(fee) || 25));

  const [formError, setFormError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(300);

  useEffect(() => {
    if (receipt) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [receipt]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const isHsaInsurance = paymentMethod === 'hsa' || paymentMethod === 'upi';
  const effectiveDue = isHsaInsurance && cardType === 'Insurance Co-Pay' ? Number(copayAmount || 25) : Number(fee || 95);

  const cardDigits = cardNumber.replace(/\D/g, '');
  const cardBrand = detectCardBrand(cardDigits);

  const handleFillDemoCard = () => {
    setFormError('');
    setCardNumber('4532 8910 2345 6789');
    setCardHolder((patientName || 'ALEX RIVERA').toUpperCase());
    setCardExpiry('12/28');
    setCardCvv('456');
    setBillingZip('78701');
  };

  const validateCardForm = () => {
    if (cardDigits.length < 15) {
      return 'Please enter a valid 15 or 16-digit US card / HSA / FSA number.';
    }
    if (!cardHolder.trim() || cardHolder.trim().length < 2) {
      return 'Please enter the cardholder name as shown on the card.';
    }
    const expiryMatch = /^(\d{2})\/(\d{2})$/.exec(cardExpiry.trim());
    if (!expiryMatch) {
      return 'Please enter expiration date in MM/YY format.';
    }
    const expMonth = Number(expiryMatch[1]);
    const expYear = 2000 + Number(expiryMatch[2]);
    if (expMonth < 1 || expMonth > 12) {
      return 'Please enter a valid expiration month (01–12).';
    }
    const now = new Date();
    if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
      return 'This card appears to be expired. Please use a valid card.';
    }
    if (!/^\d{3,4}$/.test(cardCvv.trim())) {
      return 'Please enter a valid 3 or 4 digit security code (CVV/CVC).';
    }
    return '';
  };

  const handlePayNow = async () => {
    setFormError('');

    if (!isHsaInsurance) {
      const err = validateCardForm();
      if (err) {
        setFormError(err);
        return;
      }
    } else if (!memberId.trim()) {
      setFormError('Please enter your Insurance Member ID or HSA/FSA reference.');
      return;
    }

    setProcessing(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 800));
      const txnId = `STRIPE-US-${Date.now().toString().slice(-8)}`;
      const receiptId = `RCPT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
      const last4 = cardDigits.slice(-4) || '6789';

      const paymentMeta = isHsaInsurance
        ? {
            method: 'hsa',
            methodLabel: 'Insurance Co-Pay / HSA / FSA',
            methodDetail: `${insuranceCarrier} • Member ID: ${memberId.trim()}`,
            transactionId: txnId,
            receiptId,
          }
        : {
            method: 'card',
            methodLabel: `${cardType} (${cardBrand})`,
            methodDetail: `${cardBrand} ending in •••• ${last4} (ZIP ${billingZip || '78701'})`,
            transactionId: txnId,
            receiptId,
          };

      if (onConfirmBooking) {
        await onConfirmBooking(paymentMeta);
      }

      setReceipt({
        ...paymentMeta,
        status: 'PAID',
        paidAt: new Date().toLocaleString('en-US'),
        patientName,
        patientId,
        doctorName,
        speciality,
        consultMode,
        appointmentDate: bookingDate,
        slotLabel,
        amount: effectiveDue,
      });
    } catch (error) {
      console.error('Payment failed:', error);
      setFormError('Could not complete payment. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  if (receipt) {
    return (
      <div className="bg-white rounded-3xl w-full overflow-hidden shadow-2xl border border-[#E2E8F0]">
        <div className="bg-gradient-to-r from-[#0B4F6C] to-[#0F766E] text-white p-6 relative">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-emerald-100 text-[10px] font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-3 h-3" />
                <span>Payment Confirmed (USD)</span>
              </span>
              <h3 className="text-lg font-black mt-2">Official US Telehealth Receipt</h3>
              <p className="text-xs text-teal-100 mt-0.5">
                Your visit is confirmed and your HIPAA-compliant receipt is ready.
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center flex-shrink-0">
              <Receipt className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="flex items-center justify-between bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5">
            <div className="text-xs">
              <span className="text-[10px] font-bold text-emerald-700 uppercase block">Receipt No.</span>
              <span className="font-black text-slate-900 tabular-nums">{receipt.receiptId}</span>
              <span className="text-[10px] text-slate-500 block mt-0.5 tabular-nums">Auth ID: {receipt.transactionId}</span>
            </div>
            <span className="px-3 py-1 rounded-xl bg-emerald-600 text-white text-xs font-black tracking-wider shadow-xs">
              PAID
            </span>
          </div>

          <div className="bg-[#F8FAFC] rounded-2xl border border-slate-200/80 p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Patient</span>
              <span className="font-bold text-slate-900">{receipt.patientName} ({receipt.patientId})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Provider</span>
              <span className="font-bold text-slate-900">{receipt.doctorName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Specialty &amp; Mode</span>
              <span className="font-semibold text-slate-800">{receipt.speciality} • {receipt.consultMode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Scheduled Slot</span>
              <span className="font-bold text-[#0B4F6C] tabular-nums">{receipt.appointmentDate} • {receipt.slotLabel}</span>
            </div>
            <div className="border-t border-slate-200/80 pt-2 mt-2 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Method</span>
                <span className="font-bold text-slate-900">{receipt.methodLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Billing Reference</span>
                <span className="font-semibold text-slate-700">{receipt.methodDetail}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Paid On</span>
                <span className="font-medium text-slate-700 tabular-nums">{receipt.paidAt}</span>
              </div>
            </div>
            <div className="border-t border-slate-200 pt-2.5 mt-2 flex justify-between items-baseline">
              <span className="font-bold text-slate-900">Total Amount Paid</span>
              <span className="text-xl font-black text-emerald-700 tabular-nums">${Number(receipt.amount || 0).toFixed(2)} USD</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={() => downloadPaymentReceiptPdf(receipt)}
              className="flex-1 py-3 px-4 border border-[#0B4F6C] text-[#0B4F6C] hover:bg-teal-50 rounded-2xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all"
            >
              <Download className="w-4 h-4" />
              <span>Download Receipt (PDF)</span>
            </button>
            <button
              type="button"
              onClick={() => onFinishToAppointments?.(receipt)}
              className="flex-1 py-3 px-4 bg-[#D97706] hover:bg-[#B45309] text-white rounded-2xl text-xs font-bold shadow-md flex items-center justify-center space-x-1.5 transition-all"
            >
              <span>{finishButtonLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl w-full overflow-hidden shadow-2xl border border-[#E2E8F0]">
      <div className="bg-gradient-to-r from-[#0B4F6C] to-[#083D54] text-white p-5 sm:p-6 relative flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-[10px] font-bold text-teal-200 uppercase tracking-widest">
              USD CARD • HSA / FSA • CO-PAY CHECKOUT
            </span>
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 text-[10px] font-bold tabular-nums">
              <Clock className="w-3 h-3" />
              <span>{mins}:{secs}</span>
            </span>
          </div>
          <h3 className="text-lg font-black mt-1">Confirm &amp; Pay Visit Fee (USD)</h3>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-teal-200">
            <ShieldCheck className="w-5 h-5" />
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Close payment modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-4 max-h-[78vh] overflow-y-auto">
        <div className="space-y-1.5 text-xs bg-[#F8FAFC] rounded-2xl p-3.5 border border-slate-200/70">
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Attending Provider:</span>
            <span className="font-bold text-slate-900">{doctorName} ({speciality})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Date &amp; Slot ({consultMode}):</span>
            <span className="font-bold text-[#0B4F6C] tabular-nums">{bookingDate} • {slotLabel}</span>
          </div>
          <div className="flex justify-between items-baseline pt-1.5 border-t border-slate-200/80">
            <span className="text-xs font-bold text-slate-900">Total Due (USD):</span>
            <span className="text-xl font-black text-[#0B4F6C] tabular-nums">${Number(effectiveDue).toFixed(2)}</span>
          </div>
        </div>

        {/* Select Payment Method */}
        <div className="space-y-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Select US Payment Method
          </span>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onChangePaymentMethod('card');
                setFormError('');
              }}
              className={`p-3 rounded-2xl border text-left transition-all ${
                !isHsaInsurance
                  ? 'border-2 border-[#0B4F6C] bg-teal-50/60 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center space-x-2">
                <CreditCard className={`w-4 h-4 ${!isHsaInsurance ? 'text-[#0B4F6C]' : 'text-slate-400'}`} />
                <span className="font-bold text-xs text-slate-900">Card / HSA / FSA</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-1 pl-6">Visa, Mastercard, Amex, HSA</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onChangePaymentMethod('hsa');
                setCardType('Insurance Co-Pay');
                setFormError('');
              }}
              className={`p-3 rounded-2xl border text-left transition-all ${
                isHsaInsurance
                  ? 'border-2 border-[#0B4F6C] bg-teal-50/60 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Building2 className={`w-4 h-4 ${isHsaInsurance ? 'text-[#0B4F6C]' : 'text-slate-400'}`} />
                <span className="font-bold text-xs text-slate-900">Insurance Co-Pay</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-1 pl-6">PPO, HMO, Medicare, Medicaid</span>
            </button>
          </div>
        </div>

        {/* Option A: Insurance Co-Pay */}
        {isHsaInsurance ? (
          <div className="rounded-2xl border border-teal-200 bg-gradient-to-b from-teal-50/50 to-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0B4F6C]">US Health Insurance Eligibility &amp; Co-Pay</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                Instant Real-Time Check
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Insurance Carrier</label>
                <select
                  value={insuranceCarrier}
                  onChange={(e) => setInsuranceCarrier(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                >
                  <option>Blue Cross Blue Shield (PPO)</option>
                  <option>UnitedHealthcare (Choice Plus)</option>
                  <option>Aetna (Open Access HMO)</option>
                  <option>Cigna (Connect PPO)</option>
                  <option>Medicare Part B</option>
                  <option>Medicaid Managed Care</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Member ID</label>
                <input
                  type="text"
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  placeholder="e.g. BCBS-8841-9920"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 tabular-nums"
                />
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-teal-100 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-slate-800 block">Estimated In-Network Co-Pay</span>
                <span className="text-[10px] text-slate-500">Remaining balance billed to your carrier</span>
              </div>
              <span className="text-base font-black text-[#0F766E] tabular-nums">
                ${Number(copayAmount).toFixed(2)} USD
              </span>
            </div>
          </div>
        ) : (
          /* Option B: USD Credit / Debit / HSA / FSA Card */
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200">
                {['Credit / Debit', 'HSA / FSA Card'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setCardType(type)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      cardType === type
                        ? 'bg-[#0B4F6C] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleFillDemoCard}
                className="inline-flex items-center space-x-1 text-[11px] font-bold text-[#0F766E] hover:underline"
              >
                <Sparkles className="w-3 h-3" />
                <span>Fill Demo US Card</span>
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">
                  {cardType} Number
                </label>
                <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-black text-slate-700">
                  {cardBrand}
                </span>
              </div>
              <div className="relative">
                <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={19}
                  value={cardNumber}
                  onChange={(e) => {
                    setCardNumber(formatCardNumber(e.target.value));
                    setFormError('');
                  }}
                  placeholder="4532 8910 2345 6789"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold tracking-wider text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B4F6C]"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                Cardholder Name
              </label>
              <input
                type="text"
                value={cardHolder}
                onChange={(e) => {
                  setCardHolder(e.target.value);
                  setFormError('');
                }}
                placeholder="Name printed on card"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B4F6C]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Exp (MM/YY)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={cardExpiry}
                  onChange={(e) => {
                    setCardExpiry(formatExpiry(e.target.value));
                    setFormError('');
                  }}
                  placeholder="MM/YY"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B4F6C]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  CVV / CVC
                </label>
                <div className="relative">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => {
                      setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setFormError('');
                    }}
                    placeholder="•••"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B4F6C]"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Billing ZIP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={billingZip}
                  onChange={(e) => setBillingZip(e.target.value)}
                  placeholder="78701"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B4F6C]"
                />
              </div>
            </div>

            <label className="flex items-center space-x-2 text-[11px] text-slate-600 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={saveCard}
                onChange={(e) => setSaveCard(e.target.checked)}
                className="rounded border-slate-300 text-[#0B4F6C] focus:ring-[#0B4F6C]"
              />
              <span>PCI-DSS Level 1 &amp; HIPAA-compliant Stripe tokenization</span>
            </label>
          </div>
        )}

        {formError && (
          <div role="alert" className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold">
            {formError}
          </div>
        )}

        <div className="flex items-center space-x-2 text-[10px] text-slate-500">
          <Lock className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
          <span>256-bit TLS Encrypted • HSA/FSA eligible • Instant PDF receipt</span>
        </div>

        <div className="flex space-x-3 pt-1">
          {onCancel && (
            <button
              type="button"
              disabled={processing}
              onClick={onCancel}
              className="flex-1 py-3 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-2xl text-xs font-bold transition-all"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            disabled={processing}
            onClick={handlePayNow}
            className="flex-[2] py-3 px-4 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white rounded-2xl text-xs font-bold shadow-md transition-all flex items-center justify-center space-x-1.5"
          >
            {processing ? (
              <span>Authorizing USD Payment &amp; Confirming Visit...</span>
            ) : (
              <>
                <span className="tabular-nums">
                  {`Pay $${Number(effectiveDue).toFixed(2)} USD & Confirm Visit`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentGatewayPanel;
