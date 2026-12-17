import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import TopHeader from '../../components/TopHeader';
import Sidebar from '../../components/Sidebar';
import {
  fetchAdminCmchisCards,
  fetchCmchisPreviewUrl,
  verifyAdminCmchisCard,
} from '../../utils/patientRecordsStore';
import {
  Users, Stethoscope, Calendar, DollarSign, Check, X,
  AlertCircle, ShieldCheck, ChevronRight, Search, Bell,
  LayoutDashboard, CreditCard, MessageSquare, FileCheck2, UserCog,
  Settings, HelpCircle, LogOut, Activity, Lock, Eye,
  Package, Star, BarChart2, Heart, Zap, Award, Edit, Plus, Clock, Video, Phone, Mail,
  CheckCircle2, Sparkles, Building2, ShieldAlert, FileText
} from 'lucide-react';

const getTodayIso = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

const AdminExactDashboard = ({ onLogout }) => {
  const { token } = useAuth();
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [cmchisCards, setCmchisCards] = useState([]);
  const [cmchisFilter, setCmchisFilter] = useState('all');
  const [cmchisPreviewCard, setCmchisPreviewCard] = useState(null);
  const [cmchisPreviewAsset, setCmchisPreviewAsset] = useState(null);
  const [cmchisRejectTarget, setCmchisRejectTarget] = useState(null);
  const [cmchisRejectReason, setCmchisRejectReason] = useState('');
  const [cmchisNotice, setCmchisNotice] = useState('');
  const [cmchisError, setCmchisError] = useState('');

  const loadAdminCmchis = async () => {
    const cards = await fetchAdminCmchisCards(token);
    setCmchisCards(cards);
  };

  useEffect(() => {
    loadAdminCmchis();
    const onUpdated = () => loadAdminCmchis();
    window.addEventListener('telemed_patient_data_updated', onUpdated);
    return () => window.removeEventListener('telemed_patient_data_updated', onUpdated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleOpenCmchisPreview = async (card) => {
    setCmchisPreviewCard(card);
    const asset = await fetchCmchisPreviewUrl(card, token);
    setCmchisPreviewAsset(asset);
  };

  const handleCloseCmchisPreview = () => {
    if (cmchisPreviewAsset?.revoke && cmchisPreviewAsset.url) {
      URL.revokeObjectURL(cmchisPreviewAsset.url);
    }
    setCmchisPreviewAsset(null);
    setCmchisPreviewCard(null);
  };

  const handleVerifyCmchis = async (card) => {
    setCmchisError('');
    setCmchisNotice('');
    try {
      await verifyAdminCmchisCard(token, card.id, { action: 'verify' }, card);
      await loadAdminCmchis();
      setCmchisNotice(`Verified US health insurance card (${card.card_number_masked}) for ${card.cardholder_name}.`);
      setAuditEvents((logs) => [
        { text: `US health insurance card (${card.card_number_masked}) verified for ${card.cardholder_name}`, time: 'Just now', role: 'Admin' },
        ...logs,
      ]);
    } catch (err) {
      setCmchisError(err?.message || 'Failed to verify health insurance card.');
    }
  };

  const handleRejectCmchisSubmit = async (e) => {
    e.preventDefault();
    if (!cmchisRejectTarget) return;
    setCmchisError('');
    setCmchisNotice('');
    try {
      await verifyAdminCmchisCard(
        token,
        cmchisRejectTarget.id,
        { action: 'reject', rejection_reason: cmchisRejectReason },
        cmchisRejectTarget
      );
      await loadAdminCmchis();
      setCmchisNotice(`Rejected health insurance card (${cmchisRejectTarget.card_number_masked}) with reason recorded.`);
      setAuditEvents((logs) => [
        { text: `US health insurance card (${cmchisRejectTarget.card_number_masked}) rejected: ${cmchisRejectReason}`, time: 'Just now', role: 'Admin' },
        ...logs,
      ]);
      setCmchisRejectTarget(null);
      setCmchisRejectReason('');
    } catch (err) {
      setCmchisError(err?.message || 'Failed to reject health insurance card.');
    }
  };

  // Settings State
  const [platformName, setPlatformName] = useState('MediCare+ US Telehealth');
  const [commissionRate, setCommissionRate] = useState('15');
  const [autoVerifyDoctors, setAutoVerifyDoctors] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [twoFactorAuth, setTwoFactorAuth] = useState(true);
  const [savedSettings, setSavedSettings] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');

  // Specialty Directory State
  const [specialtiesDirectory, setSpecialtiesDirectory] = useState([
    { id: 'SP-01', name: 'Internal Medicine', activeProviders: 14, baseCopayUsd: 95, enabled: true },
    { id: 'SP-02', name: 'Cardiology', activeProviders: 8, baseCopayUsd: 135, enabled: true },
    { id: 'SP-03', name: 'Dermatology', activeProviders: 11, baseCopayUsd: 120, enabled: true },
    { id: 'SP-04', name: 'Pediatrics', activeProviders: 9, baseCopayUsd: 85, enabled: true },
    { id: 'SP-05', name: 'Psychiatry & Therapy', activeProviders: 7, baseCopayUsd: 145, enabled: true },
  ]);
  const [newSpecialtyName, setNewSpecialtyName] = useState('');

  const handleToggleSpecialty = (id) => {
    setSpecialtiesDirectory((prev) =>
      prev.map((sp) => (sp.id === id ? { ...sp, enabled: !sp.enabled } : sp))
    );
  };

  const handleAddSpecialty = (e) => {
    e.preventDefault();
    const trimmed = newSpecialtyName.trim();
    if (!trimmed) return;
    setSpecialtiesDirectory((prev) => [
      { id: `SP-${String(prev.length + 1).padStart(2, '0')}`, name: trimmed, activeProviders: 1, baseCopayUsd: 95, enabled: true },
      ...prev,
    ]);
    setAuditEvents((logs) => [
      { text: `Added clinical specialty "${trimmed}" to US provider directory`, time: 'Just now', role: 'Admin' },
      ...logs,
    ]);
    setNewSpecialtyName('');
  };

  // Dynamic Data States
  const todayDate = getTodayIso();

  const [pendingDoctors, setPendingDoctors] = useState([
    {
      id: 'doc-01',
      initials: 'ER',
      name: 'Dr. Emily Rodriguez, MD',
      dept: 'Cardiology',
      time: 'Submitted 2 days ago',
      license: 'CA-A164902 | NPI: 1740293815',
      council: 'Medical Board of California',
      qualifications: 'MD, FACC (Cardiology — Johns Hopkins)',
      passedOutYear: 2014,
      experience: 10,
      fee: 135,
      languages: 'English, Spanish',
      email: 'emily.rodriguez@telemedcare.us',
      phone: '+1 (415) 890-4120',
      bio: 'Board-certified cardiologist focusing on hypertension, lipid disorders, and preventive telehealth cardiac care.',
      status: 'Pending',
    },
    {
      id: 'doc-02',
      initials: 'KT',
      name: 'Dr. Ken Tran, MD',
      dept: 'Pediatrics',
      time: 'Submitted 1 day ago',
      license: 'TX-M88219 | NPI: 1922410982',
      council: 'Texas Medical Board',
      qualifications: 'MD, FAAP (Pediatrics — Baylor College)',
      passedOutYear: 2016,
      experience: 8,
      fee: 85,
      languages: 'English, Vietnamese',
      email: 'ken.tran@telemedcare.us',
      phone: '+1 (512) 402-3118',
      bio: 'Pediatrician specializing in infant wellness, developmental milestones, and childhood respiratory telehealth.',
      status: 'Pending',
    },
    {
      id: 'doc-03',
      initials: 'AS',
      name: 'Dr. Aisha Singh, DO',
      dept: 'Dermatology',
      time: 'Submitted 5 hours ago',
      license: 'NY-298744 | NPI: 1588374920',
      council: 'New York State Board for Medicine',
      qualifications: 'DO, FAAD (Dermatology — NYU Langone)',
      passedOutYear: 2015,
      experience: 9,
      fee: 120,
      languages: 'English, Spanish',
      email: 'aisha.singh@telemedcare.us',
      phone: '+1 (212) 654-2190',
      bio: 'Clinical dermatologist experienced in eczema, acne therapy, rashes, and pediatric skin evaluations.',
      status: 'Pending',
    },
    {
      id: 'doc-04',
      initials: 'MB',
      name: 'Dr. Marcus Bell, MD',
      dept: 'Neurology',
      time: 'Submitted 1 hour ago',
      license: 'FL-ME132904 | NPI: 1629384710',
      council: 'Florida Board of Medicine',
      qualifications: 'MD (Neurology — Cleveland Clinic)',
      passedOutYear: 2012,
      experience: 12,
      fee: 145,
      languages: 'English, Tagalog',
      email: 'marcus.bell@telemedcare.us',
      phone: '+1 (305) 901-5870',
      bio: 'Attending neurologist managing migraine prophylaxis, neuropathy, epilepsy follow-ups, and teleneurology.',
      status: 'Pending',
    },
  ]);

  const [allDoctors, setAllDoctors] = useState([
    {
      id: 'D-101',
      initials: 'EC',
      name: 'Dr. Emily Carter, MD',
      dept: 'Cardiology',
      license: 'WA-MD602914 | NPI: 1194827364',
      council: 'Washington Medical Commission',
      qualifications: 'MD, FACC (Cardiology — UW Medicine)',
      passedOutYear: 2010,
      experience: 14,
      fee: 135,
      languages: 'English, Spanish',
      email: 'emily.carter@telemedcare.us',
      phone: '+1 (206) 811-4021',
      bio: 'Board-certified cardiologist managing chronic hypertension, arrhythmia, and post-procedure follow-ups.',
      rating: 4.9,
      consultations: 142,
      status: 'Verified',
    },
    {
      id: 'D-102',
      initials: 'SJ',
      name: 'Dr. Sarah Jenkins, MD',
      dept: 'Internal Medicine',
      license: 'CA-A148291 | NPI: 1487293014',
      council: 'Medical Board of California',
      qualifications: 'MD (Internal Medicine — Stanford University)',
      passedOutYear: 2013,
      experience: 12,
      fee: 95,
      languages: 'English, Spanish',
      email: 'dr.sharma@telemed.com',
      phone: '+1 (415) 890-3412',
      bio: 'Board-certified Internal Medicine physician specializing in primary care, hypertension, diabetes, and preventive health.',
      rating: 4.9,
      consultations: 128,
      status: 'Verified',
    },
    {
      id: 'D-103',
      initials: 'MV',
      name: 'Dr. Marcus Vance, MD',
      dept: 'Dermatology',
      license: 'NY-294810 | NPI: 1831549207',
      council: 'New York State Board for Medicine',
      qualifications: 'MD, FAAD (Dermatology — Columbia)',
      passedOutYear: 2015,
      experience: 10,
      fee: 120,
      languages: 'English, Mandarin',
      email: 'dr.ananya@telemed.com',
      phone: '+1 (212) 400-8902',
      bio: 'Board-certified dermatologist experienced in teledermatology, acne care, psoriasis, and allergy screenings.',
      rating: 4.8,
      consultations: 115,
      status: 'Verified',
    },
    {
      id: 'D-104',
      initials: 'MP',
      name: 'Dr. Marcus Patel, MD',
      dept: 'Pediatrics',
      license: 'IL-03614829 | NPI: 1376529104',
      council: 'Illinois State Medical Board',
      qualifications: 'MD, FAAP (Pediatrics — Northwestern)',
      passedOutYear: 2014,
      experience: 11,
      fee: 90,
      languages: 'English, Spanish',
      email: 'marcus.patel@telemedcare.us',
      phone: '+1 (312) 250-5320',
      bio: 'Pediatric consultant focused on childhood immunizations, nutrition, and acute pediatric care.',
      rating: 4.6,
      consultations: 98,
      status: 'Verified',
    },
    {
      id: 'D-105',
      initials: 'LK',
      name: 'Dr. Lisa Kim, MD',
      dept: 'Neurology',
      license: 'MA-268419 | NPI: 1053829174',
      council: 'Massachusetts Board of Registration in Medicine',
      qualifications: 'MD (Neurology — Harvard / MGH)',
      passedOutYear: 2013,
      experience: 11,
      fee: 145,
      languages: 'English, Mandarin',
      email: 'lisa.kim@telemedcare.us',
      phone: '+1 (617) 901-3120',
      bio: 'Specialist in migraine disorders, vertigo, and teleneurology follow-ups.',
      rating: 4.5,
      consultations: 72,
      status: 'Verified',
    },
  ]);

  const [patientsRegistry, setPatientsRegistry] = useState([
    {
      id: 'PAT-2841',
      initials: 'AR',
      name: 'Alex Rivera',
      email: 'patient@telemed.com',
      phone: '+1 (555) 010-0199',
      age: 30,
      gender: 'Non-binary',
      bloodGroup: 'O+',
      city: 'Austin, TX',
      allergies: 'Penicillin',
      conditions: 'Mild Asthma',
      lastVisit: todayDate,
      appointmentsCount: 4,
      status: 'Active',
    },
    {
      id: 'PAT-1021',
      initials: 'SJ',
      name: 'Sarah Johnson',
      email: 'sarah.j@email.com',
      phone: '+1 (555) 201-2345',
      age: 32,
      gender: 'Female',
      bloodGroup: 'O+',
      city: 'San Francisco, CA',
      allergies: 'None reported',
      conditions: 'Hypertension Stage 1',
      lastVisit: todayDate,
      appointmentsCount: 6,
      status: 'Active',
    },
    {
      id: 'PAT-1045',
      initials: 'MC',
      name: 'Michael Chen',
      email: 'michael.c@email.com',
      phone: '+1 (555) 811-7654',
      age: 45,
      gender: 'Male',
      bloodGroup: 'A+',
      city: 'Seattle, WA',
      allergies: 'Sulfa Drugs',
      conditions: 'Type 2 Diabetes',
      lastVisit: '11/28/2026',
      appointmentsCount: 3,
      status: 'Pending Verification',
    },
    {
      id: 'PAT-1088',
      initials: 'CB',
      name: 'Claire Bennett',
      email: 'claire.bennett@email.com',
      phone: '+1 (555) 742-9104',
      age: 28,
      gender: 'Female',
      bloodGroup: 'AB+',
      city: 'Chicago, IL',
      allergies: 'Dust Mites',
      conditions: 'Arrhythmia Evaluation',
      lastVisit: todayDate,
      appointmentsCount: 2,
      status: 'Active',
    },
    {
      id: 'PAT-1099',
      initials: 'EL',
      name: 'Elena Lopez',
      email: 'elena.lopez@email.com',
      phone: '+1 (555) 711-4901',
      age: 36,
      gender: 'Female',
      bloodGroup: 'O-',
      city: 'Miami, FL',
      allergies: 'None reported',
      conditions: 'None',
      lastVisit: '10/18/2026',
      appointmentsCount: 1,
      status: 'Suspended',
    },
  ]);

  const [adminAppointments, setAdminAppointments] = useState(() => {
    const base = [
      {
        id: 'APT-901',
        patientName: 'Alex Rivera',
        patientId: 'PAT-2841',
        doctorName: 'Dr. Sarah Jenkins, MD',
        speciality: 'Internal Medicine',
        date: todayDate,
        startTime: '09:30 AM',
        endTime: '10:00 AM',
        mode: 'Video',
        fee: 95,
        status: 'Completed',
        notes: 'Annual wellness & medication refill review',
      },
      {
        id: 'APT-902',
        patientName: 'Sarah Johnson',
        patientId: 'PAT-1021',
        doctorName: 'Dr. Emily Carter, MD',
        speciality: 'Cardiology',
        date: todayDate,
        startTime: '11:00 AM',
        endTime: '11:30 AM',
        mode: 'Video',
        fee: 135,
        status: 'In Progress',
        notes: 'Blood pressure & cardiac risk follow-up',
      },
      {
        id: 'APT-903',
        patientName: 'Claire Bennett',
        patientId: 'PAT-1088',
        doctorName: 'Dr. Marcus Vance, MD',
        speciality: 'Dermatology',
        date: todayDate,
        startTime: '02:00 PM',
        endTime: '02:30 PM',
        mode: 'Video',
        fee: 120,
        status: 'Confirmed',
        notes: 'Dermatology skin rash consultation',
      },
      {
        id: 'APT-904',
        patientName: 'Michael Chen',
        patientId: 'PAT-1045',
        doctorName: 'Dr. Marcus Patel, MD',
        speciality: 'Pediatrics',
        date: todayDate,
        startTime: '04:30 PM',
        endTime: '05:00 PM',
        mode: 'Audio',
        fee: 90,
        status: 'Confirmed',
        notes: 'Pediatric immunization guidance',
      },
    ];
    try {
      const demo = JSON.parse(localStorage.getItem('telemed_demo_appointments') || '[]');
      if (Array.isArray(demo) && demo.length > 0) {
        const mappedDemo = demo.map((a) => ({
          id: a.id,
          patientName: 'Alex Rivera',
          patientId: 'PAT-2841',
          doctorName: a.doctor?.user?.full_name || 'Dr. Sarah Jenkins, MD',
          speciality: a.doctor?.speciality?.name || 'Internal Medicine',
          date: a.appointment_date || todayDate,
          startTime: a.start_time || '12:00 PM',
          endTime: a.end_time || '12:30 PM',
          mode: 'Video',
          fee: a.fee || 95,
          status: a.status === 'cancelled' ? 'Cancelled' : a.status === 'completed' ? 'Completed' : 'Confirmed',
          notes: a.ai_intake_summary || 'Patient portal booking',
        }));
        return [...mappedDemo, ...base];
      }
    } catch {
      // Ignore storage error
    }
    return base;
  });

  // Search / Filter / Modal States
  const [doctorSearch, setDoctorSearch] = useState('');
  const doctorSearchInputRef = useRef(null);
  const [doctorStatusFilter, setDoctorStatusFilter] = useState('All');
  const [selectedDoctorDetail, setSelectedDoctorDetail] = useState(null);

  const [patientSearch, setPatientSearch] = useState('');
  const [patientStatusFilter, setPatientStatusFilter] = useState('All');
  const [selectedPatientDetail, setSelectedPatientDetail] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [userEditForm, setUserEditForm] = useState({ name: '', email: '', role: 'Patient' });
  const [showAddPatientModal, setShowAddPatientModal] = useState(false);
  const [newPatientForm, setNewPatientForm] = useState({
    name: '',
    email: '',
    phone: '',
    age: '',
    gender: 'Female',
    bloodGroup: 'O+',
    city: '',
    allergies: '',
    conditions: '',
  });

  const [appointmentSearch, setAppointmentSearch] = useState('');
  const [appointmentStatusFilter, setAppointmentStatusFilter] = useState('All');
  const [selectedAppointmentDetail, setSelectedAppointmentDetail] = useState(null);
  const [showAddAppointmentModal, setShowAddAppointmentModal] = useState(false);
  const [newAptForm, setNewAptForm] = useState({
    patientName: 'Alex Rivera',
    doctorName: 'Dr. Sarah Jenkins, MD',
    date: todayDate,
    startTime: '15:00',
    endTime: '15:30',
    mode: 'Video',
    notes: '',
  });

  const [transactions, setTransactions] = useState([
    { id: 'TXN-89210', patient: 'James Lee', doctor: 'Dr. Emily Carter, MD', apt: '#4021', amount: '+$135.00', status: 'Paid', date: 'Today, 08:45 AM' },
    { id: 'RF-55401', patient: 'Maria Gonzalez', doctor: 'Dr. Sarah Jenkins, MD', apt: '#1189', amount: '-$95.00', status: 'Refunded', date: 'Today, 08:20 AM' },
    { id: 'TXN-88993', patient: 'Robert Kim', doctor: 'Dr. Emily Carter, MD', apt: '#4015', amount: '+$135.00', status: 'Paid', date: 'Yesterday' },
    { id: 'TXN-88412', patient: 'Anita Lopez', doctor: 'Dr. Marcus Vance, MD', apt: '#3988', amount: '+$120.00', status: 'Paid', date: 'Yesterday' },
  ]);

  const [complaints, setComplaints] = useState([
    { id: 'TKT-101', title: 'Slow video during consult', patient: 'Patient ID #2841', doctor: 'Dr. Carter', time: 'Opened 1h ago', priority: 'High', status: 'Open' },
    { id: 'TKT-102', title: 'HSA / Co-Pay billing adjustment', patient: 'Patient ID #1955', doctor: 'Dr. Jenkins', time: 'Opened 1 day ago', priority: 'Medium', status: 'In Review' },
    { id: 'TKT-103', title: 'Audio delay on Chrome mobile', patient: 'Patient ID #3112', doctor: 'Dr. Vance', time: 'Opened 2 days ago', priority: 'Low', status: 'Resolved' },
  ]);

  const [auditEvents, setAuditEvents] = useState([
    { text: 'Dr. Emily Carter, MD NPI credential verified by Admin', time: 'Today, 08:45 AM', role: 'Superadmin' },
    { text: 'Refund processed for TXN-55401 ($95.00 USD) by Finance', time: 'Today, 08:20 AM', role: 'Finance' },
    { text: 'User role updated: nurse_jane → Nurse Practitioner', time: 'Yesterday, 05:12 PM', role: 'Admin' },
    { text: 'HIPAA & HITECH Act PHI compliance audit report generated', time: '11/14/2026, 10:00 AM', role: 'Security Bot' },
  ]);

  const [usersList, setUsersList] = useState([
    { id: 'USR-01', initials: 'SC', name: 'Sarah Chen, MHA', role: 'Admin', roleClass: 'bg-teal-100 text-teal-800', email: 'admin@telemed.com', status: 'Active', date: '09/12/2024' },
    { id: 'USR-02', initials: 'SJ', name: 'Dr. Sarah Jenkins, MD', role: 'Doctor', roleClass: 'bg-sky-100 text-sky-800', email: 'dr.sharma@telemed.com', status: 'Active', date: '08/03/2025' },
    { id: 'USR-03', initials: 'EL', name: 'Elena Lopez', role: 'Patient', roleClass: 'bg-slate-100 text-slate-700', email: 'elena.lopez@email.com', status: 'Suspended', date: '10/01/2025' },
    { id: 'USR-04', initials: 'DT', name: 'David Tan', role: 'Finance', roleClass: 'bg-purple-100 text-purple-800', email: 'david.tan@telemedcare.us', status: 'Active', date: '07/19/2025' },
    { id: 'USR-05', initials: 'AR', name: 'Alex Rivera', role: 'Patient', roleClass: 'bg-slate-100 text-slate-700', email: 'patient@telemed.com', status: 'Active', date: '11/12/2025' },
  ]);

  // Health Packages State (USD)
  const [healthPackages, setHealthPackages] = useState([
    { id: 'PKG-01', name: 'Comprehensive Wellness Lab Panel', icon: 'activity', tests: 72, price: 149, originalPrice: 249, category: 'Wellness', bookings: 342, status: 'Active' },
    { id: 'PKG-02', name: 'Diabetes & A1c Care Panel', icon: 'heart', tests: 18, price: 79, originalPrice: 120, category: 'Chronic', bookings: 215, status: 'Active' },
    { id: 'PKG-03', name: 'Executive Cardiac Risk Screen', icon: 'zap', tests: 24, price: 199, originalPrice: 320, category: 'Cardiac', bookings: 189, status: 'Active' },
    { id: 'PKG-04', name: 'Thyroid Hormone Panel', icon: 'shield', tests: 8, price: 59, originalPrice: 95, category: 'Hormonal', bookings: 128, status: 'Inactive' },
    { id: 'PKG-05', name: 'Women\'s Preventive Screening', icon: 'star', tests: 36, price: 129, originalPrice: 199, category: 'Wellness', bookings: 97, status: 'Active' },
  ]);
  const [showPackageEditor, setShowPackageEditor] = useState(false);
  const [editingPackageId, setEditingPackageId] = useState(null);
  const [packageForm, setPackageForm] = useState({ name: '', category: 'Wellness', tests: 1, price: '', originalPrice: '' });

  // Doctor Performance State
  const [doctorPerformance] = useState([
    { id: 'D1', initials: 'EC', name: 'Dr. Emily Carter, MD', dept: 'Cardiology', consultations: 142, rating: 4.9, revenue: 18540, responseTime: '8 min', status: 'Top Performer' },
    { id: 'D2', initials: 'SJ', name: 'Dr. Sarah Jenkins, MD', dept: 'Internal Medicine', consultations: 128, rating: 4.9, revenue: 15320, responseTime: '10 min', status: 'Active' },
    { id: 'D3', initials: 'MV', name: 'Dr. Marcus Vance, MD', dept: 'Dermatology', consultations: 115, rating: 4.8, revenue: 13750, responseTime: '11 min', status: 'Active' },
    { id: 'D4', initials: 'MP', name: 'Dr. Marcus Patel, MD', dept: 'Pediatrics', consultations: 98, rating: 4.6, revenue: 11200, responseTime: '15 min', status: 'Active' },
    { id: 'D5', initials: 'LK', name: 'Dr. Lisa Kim, MD', dept: 'Neurology', consultations: 72, rating: 4.5, revenue: 9870, responseTime: '19 min', status: 'Needs Review' },
  ]);

  // Revenue Analytics
  const revenueData = [
    { month: 'Jun', amount: 32400, consultations: 680 },
    { month: 'Jul', amount: 38750, consultations: 812 },
    { month: 'Aug', amount: 35200, consultations: 738 },
    { month: 'Sep', amount: 41900, consultations: 879 },
    { month: 'Oct', amount: 44600, consultations: 936 },
    { month: 'Nov', amount: 48920, consultations: 1024 },
  ];
  const maxRevenue = Math.max(...revenueData.map(d => d.amount));

  // Handlers
  const handleApproveDoctor = (docId) => {
    const doc = pendingDoctors.find(d => d.id === docId);
    setPendingDoctors(pendingDoctors.filter(d => d.id !== docId));
    if (doc) {
      setAllDoctors((prev) => [
        {
          ...doc,
          status: 'Verified',
          rating: 5.0,
          consultations: 0,
        },
        ...prev,
      ]);
    }
    if (selectedDoctorDetail?.id === docId) setSelectedDoctorDetail(null);
    setAuditEvents([
      { text: `${doc ? doc.name : docId} approved by Admin`, time: 'Just now', role: 'Superadmin' },
      ...auditEvents,
    ]);
  };

  const handleRejectDoctor = (docId) => {
    const doc = pendingDoctors.find(d => d.id === docId);
    setPendingDoctors(pendingDoctors.filter(d => d.id !== docId));
    if (doc) {
      setAllDoctors((prev) => [
        {
          ...doc,
          status: 'Rejected',
          rating: 0,
          consultations: 0,
        },
        ...prev,
      ]);
    }
    if (selectedDoctorDetail?.id === docId) setSelectedDoctorDetail(null);
    setAuditEvents([
      { text: `${doc ? doc.name : docId} application rejected`, time: 'Just now', role: 'Superadmin' },
      ...auditEvents,
    ]);
  };

  const handleToggleDoctorStatus = (docId) => {
    setAllDoctors((prev) =>
      prev.map((d) => {
        if (d.id !== docId) return d;
        const nextStatus = d.status === 'Verified' ? 'Suspended' : 'Verified';
        setAuditEvents((logs) => [
          { text: `${d.name} status changed to ${nextStatus}`, time: 'Just now', role: 'Superadmin' },
          ...logs,
        ]);
        return { ...d, status: nextStatus };
      })
    );
  };

  const handleTogglePatientStatus = (patId, targetStatus = null) => {
    setPatientsRegistry((prev) =>
      prev.map((p) => {
        if (p.id !== patId) return p;
        const nextStatus = targetStatus || (p.status === 'Active' ? 'Suspended' : 'Active');
        setAuditEvents((logs) => [
          { text: `Patient ${p.name} (${p.id}) marked ${nextStatus}`, time: 'Just now', role: 'Admin' },
          ...logs,
        ]);
        return { ...p, status: nextStatus };
      })
    );
  };

  const handleCreatePatient = (e) => {
    e.preventDefault();
    const initials = newPatientForm.name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'PT';
    const created = {
      id: `PAT-${Math.floor(3000 + Math.random() * 6999)}`,
      initials,
      name: newPatientForm.name.trim(),
      email: newPatientForm.email.trim(),
      phone: newPatientForm.phone.trim(),
      age: Number(newPatientForm.age) || 28,
      gender: newPatientForm.gender,
      bloodGroup: newPatientForm.bloodGroup,
      city: newPatientForm.city.trim() || 'India',
      allergies: newPatientForm.allergies.trim() || 'None reported',
      conditions: newPatientForm.conditions.trim() || 'None reported',
      lastVisit: todayDate,
      appointmentsCount: 0,
      status: 'Active',
    };
    setPatientsRegistry((prev) => [created, ...prev]);
    setAuditEvents((logs) => [
      { text: `Registered new patient ${created.name} (${created.id})`, time: 'Just now', role: 'Admin' },
      ...logs,
    ]);
    setNewPatientForm({
      name: '',
      email: '',
      phone: '',
      age: '',
      gender: 'Female',
      bloodGroup: 'O+',
      city: '',
      allergies: '',
      conditions: '',
    });
    setShowAddPatientModal(false);
  };

  const handleUpdateAppointmentStatus = (aptId, nextStatus) => {
    setAdminAppointments((prev) =>
      prev.map((a) => (a.id === aptId ? { ...a, status: nextStatus } : a))
    );
    setAuditEvents((logs) => [
      { text: `Appointment ${aptId} updated to ${nextStatus}`, time: 'Just now', role: 'Admin' },
      ...logs,
    ]);
  };

  const handleCreateAdminAppointment = (e) => {
    e.preventDefault();
    const pat = patientsRegistry.find((p) => p.name === newAptForm.patientName);
    const doc = allDoctors.find((d) => d.name === newAptForm.doctorName) || allDoctors[0];
    const created = {
      id: `APT-${Math.floor(1000 + Math.random() * 8999)}`,
      patientName: newAptForm.patientName,
      patientId: pat?.id || 'PAT-NEW',
      doctorName: doc?.name || newAptForm.doctorName,
      speciality: doc?.dept || 'General Medicine',
      date: newAptForm.date,
      startTime: newAptForm.startTime,
      endTime: newAptForm.endTime,
      mode: newAptForm.mode,
      fee: doc?.fee || 500,
      status: 'Confirmed',
      notes: newAptForm.notes.trim() || 'Scheduled by Admin Desk',
    };
    setAdminAppointments((prev) => [created, ...prev]);
    setAuditEvents((logs) => [
      { text: `Scheduled appointment ${created.id} (${created.patientName} with ${created.doctorName})`, time: 'Just now', role: 'Admin' },
      ...logs,
    ]);
    setShowAddAppointmentModal(false);
  };

  const todaysAppointments = useMemo(
    () => adminAppointments.filter((a) => a.date === todayDate),
    [adminAppointments, todayDate]
  );

  const filteredAllDoctors = useMemo(() => {
    const q = doctorSearch.trim().toLowerCase();
    return allDoctors.filter((d) => {
      const matchStatus = doctorStatusFilter === 'All' || d.status === doctorStatusFilter;
      const matchQuery =
        !q ||
        [d.name, d.dept, d.license, d.council, d.qualifications].join(' ').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [allDoctors, doctorSearch, doctorStatusFilter]);

  const filteredPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    return patientsRegistry.filter((p) => {
      const matchStatus = patientStatusFilter === 'All' || p.status === patientStatusFilter;
      const matchQuery =
        !q ||
        [p.name, p.id, p.email, p.phone, p.city, p.conditions].join(' ').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [patientsRegistry, patientSearch, patientStatusFilter]);

  const filteredAppointments = useMemo(() => {
    const q = appointmentSearch.trim().toLowerCase();
    return adminAppointments.filter((a) => {
      const matchStatus =
        appointmentStatusFilter === 'All' ||
        (appointmentStatusFilter === 'Today' && a.date === todayDate) ||
        a.status === appointmentStatusFilter;
      const matchQuery =
        !q ||
        [a.id, a.patientName, a.patientId, a.doctorName, a.speciality, a.notes].join(' ').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [adminAppointments, appointmentSearch, appointmentStatusFilter, todayDate]);

  const handleToggleUserStatus = (userId) => {
    setUsersList(usersList.map(u => {
      if (u.id === userId) {
        const newStatus = u.status === 'Active' ? 'Suspended' : 'Active';
        return { ...u, status: newStatus };
      }
      return u;
    }));
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setSavedSettings(true);
    setTimeout(() => setSavedSettings(false), 3000);
  };

  const handleTogglePackage = (pkgId) => {
    setHealthPackages(healthPackages.map(p =>
      p.id === pkgId ? { ...p, status: p.status === 'Active' ? 'Inactive' : 'Active' } : p
    ));
  };

  const openUserEditor = (user) => {
    setEditingUser(user);
    setUserEditForm({ name: user.name, email: user.email, role: user.role });
  };

  const handleSaveUser = (event) => {
    event.preventDefault();
    if (!editingUser) return;
    const roleClasses = { Admin: 'bg-teal-100 text-teal-800', Doctor: 'bg-sky-100 text-sky-800', Patient: 'bg-slate-100 text-slate-700', Finance: 'bg-purple-100 text-purple-800' };
    setUsersList((items) => items.map((item) => item.id === editingUser.id ? {
      ...item, ...userEditForm, initials: userEditForm.name.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(), roleClass: roleClasses[userEditForm.role] || roleClasses.Patient,
    } : item));
    setEditingUser(null);
  };

  const openPackageEditor = (pkg = null) => {
    setEditingPackageId(pkg?.id || null);
    setPackageForm(pkg ? { name: pkg.name, category: pkg.category, tests: pkg.tests, price: String(pkg.price), originalPrice: String(pkg.originalPrice) } : { name: '', category: 'Wellness', tests: 1, price: '', originalPrice: '' });
    setShowPackageEditor(true);
  };

  const handleSavePackage = (event) => {
    event.preventDefault();
    const updated = { name: packageForm.name.trim(), category: packageForm.category.trim(), tests: Number(packageForm.tests), price: Number(packageForm.price), originalPrice: Number(packageForm.originalPrice) };
    if (!updated.name || !updated.price || !updated.originalPrice) return;
    if (editingPackageId) setHealthPackages((items) => items.map((pkg) => pkg.id === editingPackageId ? { ...pkg, ...updated } : pkg));
    else setHealthPackages((items) => [...items, { id: `PKG-${Date.now()}`, icon: 'activity', bookings: 0, status: 'Active', ...updated }]);
    setShowPackageEditor(false);
  };

  const pendingCmchisCount = cmchisCards.filter((c) => c.verification_status === 'pending').length;

  const navItems = [
    { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'Doctors', label: 'Provider Roster', icon: Stethoscope, badge: pendingDoctors.length > 0 ? pendingDoctors.length : null },
    { id: 'Patients', label: 'Patients', icon: Users },
    { id: 'Insurance Verification', label: 'Insurance Queue', icon: CreditCard, badge: pendingCmchisCount > 0 ? pendingCmchisCount : null },
    { id: 'Appointments', label: 'Appointments', icon: Calendar },
    { id: 'Payments & Refunds', label: 'Payments ($)', icon: DollarSign },
    { id: 'Complaints & Support', label: 'Support Inbox', icon: MessageSquare, badge: complaints.filter(c => c.status !== 'Resolved').length },
    { id: 'Audit Logs', label: 'HIPAA Audit Logs', icon: FileCheck2 },
    { id: 'User Management', label: 'User Roles', icon: UserCog },
    { id: 'Health Packages', label: 'Lab Packages', icon: Package },
    { id: 'Revenue Analytics', label: 'Revenue ($)', icon: BarChart2 },
    { id: 'Doctor Performance', label: 'Provider Metrics', icon: Star },
    { id: 'Settings', label: 'Settings', icon: Settings },
  ];

  // ── Reusable Toggle Switch ──────────────────────────────────────────────
  const ToggleSwitch = ({ checked, onChange, label, description }) => (
    <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 cursor-pointer hover:bg-slate-100 transition-colors">
      <div>
        <span className="text-xs font-bold text-slate-800 block">{label}</span>
        {description && <span className="text-[10px] text-slate-500">{description}</span>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${checked ? 'bg-[#0F766E]' : 'bg-slate-300'}`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-1'}`}
        />
      </button>
    </label>
  );

  return (
    <div className="h-screen overflow-hidden bg-[#F3F6F8] text-slate-800 font-sans antialiased flex flex-col select-none">
      <TopHeader
        portalTitle="MediCare+ Telehealth"
        subtitle="Clinical Operations & HIPAA Admin Console"
        roleLabel="Platform Administrator"
        notificationRole="admin"
        onNotificationNavigate={() => setActiveNav('Audit Logs')}
        onNotificationViewAll={() => setActiveNav('Complaints & Support')}
        onBrandClick={() => setActiveNav('Dashboard')}
        searchValue={headerSearch}
        onSearchChange={setHeaderSearch}
        searchPlaceholder="Search NPI, doctors, or patients..."
        onSearchClick={() => {
          setActiveNav('Doctors');
          setDoctorSearch(headerSearch);
          window.setTimeout(() => doctorSearchInputRef.current?.focus(), 0);
        }}
        profileName="Sarah Chen, MHA"
        profileRoleSubtitle="HIPAA Privacy Officer • US Ops"
        onProfileClick={() => setActiveNav('Settings')}
        liveBadgeLabel="HIPAA Systems Operational"
      />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar
          activeRole="admin"
          navItems={navItems}
          activeNav={activeNav}
          onSelectNav={(id) => setActiveNav(id)}
          profileName="Sarah Chen, MHA"
          profileSubtext="VP Clinical Ops • HIPAA Admin"
          onProfileClick={() => setActiveNav('Settings')}
          onPromoAction={() => setActiveNav('Audit Logs')}
          onSignOut={onLogout}
        />

        <main className="flex-1 min-h-0 bg-[#F3F6F8] p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto space-y-6">

            {/* ══════════════════════════════════════════════════════════
                1. UNIFIED ADMIN DASHBOARD OVERVIEW (Patient Dashboard UI)
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Dashboard' && (
              <>
                {/* Welcome Hero Banner */}
                <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B4F6C] via-[#0F766E] to-[#083D54] text-white p-6 lg:p-8 shadow-lg border border-teal-800/30">
                  <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/5 pointer-events-none" />
                  <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    <div className="space-y-3 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 border border-emerald-400/30 text-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                          System Health: 99.98% Uptime • HIPAA &amp; HITECH Active
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-white/15 border border-white/25 text-teal-50 tabular-nums">
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                          {pendingDoctors.length} Credential Reviews • {pendingCmchisCount} Insurance Cards Pending
                        </span>
                      </div>

                      <div>
                        <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                          Clinical Operations &amp; HIPAA Compliance Console
                        </h2>
                        <p className="text-sm text-teal-100/90 mt-1">
                          Oversee US physician NPI credentialing, patient health insurance verification, audit trails, and USD clinical billing.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveNav('Doctors')}
                        className="px-5 py-3 bg-[#D97706] hover:bg-[#B45309] text-white rounded-xl text-sm font-bold shadow-lg flex items-center gap-2 transition-all active:scale-95"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Review Pending Provider Credentials</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveNav('Insurance Verification')}
                        className="px-4 py-3 bg-white/10 hover:bg-white/20 border border-white/25 text-white rounded-xl text-xs font-bold transition-colors tabular-nums"
                      >
                        Insurance Queue ({pendingCmchisCount})
                      </button>
                    </div>
                  </div>
                </section>

                {/* 4-Card KPI Stat Row */}
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      label: 'Verified Providers',
                      value: String(allDoctors.filter(d => d.status === 'Verified').length),
                      sub: `${pendingDoctors.length} awaiting NPI/Board review`,
                      Icon: Stethoscope,
                      bg: 'bg-teal-50 text-[#0B4F6C]',
                      accent: 'text-[#0F766E]',
                      onClick: () => setActiveNav('Doctors'),
                    },
                    {
                      label: 'Active Patients',
                      value: String(patientsRegistry.filter(p => p.status === 'Active').length),
                      sub: `${patientsRegistry.length} total HIPAA charts`,
                      Icon: Users,
                      bg: 'bg-sky-50 text-[#0B4F6C]',
                      accent: 'text-[#0B4F6C]',
                      onClick: () => setActiveNav('Patients'),
                    },
                    {
                      label: 'Visits Today',
                      value: String(todaysAppointments.length),
                      sub: `${todaysAppointments.filter(a => a.status === 'Completed').length} completed • ${todaysAppointments.filter(a => a.status === 'In Progress').length} live`,
                      Icon: Calendar,
                      bg: 'bg-amber-50 text-[#D97706]',
                      accent: 'text-[#D97706]',
                      onClick: () => setActiveNav('Appointments'),
                    },
                    {
                      label: 'Gross Platform Volume ($)',
                      value: '$48,920',
                      sub: '↑ 6.2% MTD • USD Settlements',
                      Icon: DollarSign,
                      bg: 'bg-emerald-50 text-emerald-700',
                      accent: 'text-emerald-600',
                      onClick: () => setActiveNav('Revenue Analytics'),
                    },
                  ].map((card, i) => (
                    <div
                      key={i}
                      onClick={card.onClick}
                      className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs cursor-pointer hover:border-teal-300 transition-colors flex items-start justify-between"
                    >
                      <div>
                        <span className="text-xs font-semibold text-slate-500 block">{card.label}</span>
                        <span className="text-2xl font-black text-slate-900 mt-1 block tabular-nums">{card.value}</span>
                        <span className={`text-[11px] font-semibold mt-1 block ${card.accent}`}>{card.sub}</span>
                      </div>
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.bg}`}>
                        <card.Icon className="w-5 h-5" />
                      </div>
                    </div>
                  ))}
                </section>

                {/* Asymmetric 2-Column Operations Workspace */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left Column (7 cols): Provider Credential & NPI Queue + Patient Insurance Queue */}
                  <div className="lg:col-span-7 space-y-6">
                    {/* Provider Credential & NPI Verification Queue */}
                    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E2E8F0] shadow-xs space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-extrabold text-slate-900">Provider Credential &amp; NPI Verification Queue</h3>
                          <p className="text-xs text-slate-500">Verify 10-digit NPI numbers and US State Medical Board licenses</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 tabular-nums">
                          {pendingDoctors.length} Pending
                        </span>
                      </div>

                      {pendingDoctors.length === 0 ? (
                        <div className="text-center py-6 text-slate-400 text-xs bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                          <Check className="w-6 h-6 mx-auto mb-1 text-emerald-500" />
                          All pending provider credential applications have been reviewed.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {pendingDoctors.slice(0, 3).map(doc => (
                            <div key={doc.id} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-10 h-10 rounded-full bg-[#0B4F6C] text-white font-bold text-xs flex items-center justify-center flex-shrink-0">
                                    {doc.initials}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-bold text-sm text-slate-900">{doc.name}</span>
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">{doc.status}</span>
                                    </div>
                                    <span className="text-xs font-semibold text-[#0F766E] block">
                                      {doc.dept} • {doc.qualifications}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                  <button onClick={() => setSelectedDoctorDetail(doc)} className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1">
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Details</span>
                                  </button>
                                  <button onClick={() => handleApproveDoctor(doc.id)} className="px-3 py-1.5 bg-[#0F766E] hover:bg-[#0B4F6C] text-white rounded-lg text-xs font-bold shadow-xs">Approve</button>
                                  <button onClick={() => handleRejectDoctor(doc.id)} className="px-2.5 py-1.5 border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-xs font-bold">Reject</button>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                                <div className="flex items-center gap-1.5">
                                  <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E] flex-shrink-0" />
                                  <span className="tabular-nums">License / NPI: <strong className="text-slate-900">{doc.license}</strong></span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Building2 className="w-3.5 h-3.5 text-[#0F766E] flex-shrink-0" />
                                  <span>{doc.council}</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <button onClick={() => setActiveNav('Doctors')} className="text-xs font-bold text-[#0F766E] hover:underline block">
                        View all {pendingDoctors.length} pending &amp; verified providers →
                      </button>
                    </div>

                    {/* Patient Insurance Card Verification Queue */}
                    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E2E8F0] shadow-xs space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-extrabold text-slate-900">Patient Insurance Verification Queue</h3>
                          <p className="text-xs text-slate-500">Approve or reject uploaded PPO, HMO, Medicare &amp; Medicaid coverage cards</p>
                        </div>
                        <button
                          type="button"
                          onClick={loadAdminCmchis}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
                        >
                          Refresh
                        </button>
                      </div>

                      {cmchisNotice && (
                        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800">{cmchisNotice}</div>
                      )}

                      {cmchisCards.length === 0 ? (
                        <div className="p-6 text-center rounded-xl bg-[#F8FAFC] border border-dashed border-slate-200 text-xs text-slate-500">
                          No uploaded patient health insurance cards pending review.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {cmchisCards.slice(0, 3).map((card) => (
                            <div key={card.id} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-slate-900">{card.cardholder_name}</span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    card.verification_status === 'verified' ? 'bg-emerald-100 text-emerald-800' :
                                    card.verification_status === 'rejected' ? 'bg-red-100 text-red-800' :
                                    'bg-amber-100 text-amber-800'
                                  }`}>{card.verification_status}</span>
                                </div>
                                <span className="text-xs text-[#0F766E] font-semibold block">
                                  {card.scheme_name || 'US Health Insurance'} • Member: <span className="font-mono tabular-nums">{card.card_number_masked}</span>
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleOpenCmchisPreview(card)}
                                  className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold"
                                >
                                  Preview
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleVerifyCmchis(card)}
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                                >
                                  Verify
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCmchisRejectTarget(card);
                                    setCmchisRejectReason(card.rejection_reason || '');
                                  }}
                                  className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 rounded-lg text-xs font-bold"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <button onClick={() => setActiveNav('Insurance Verification')} className="text-xs font-bold text-[#0F766E] hover:underline block">
                        Open full Patient Insurance Verification queue →
                      </button>
                    </div>
                  </div>

                  {/* Right Column (5 cols): Recent HIPAA Audit Logs + Specialty Directory Management */}
                  <div className="lg:col-span-5 space-y-6">
                    {/* Recent HIPAA Audit Logs */}
                    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E2E8F0] shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                            <Lock className="w-4 h-4 text-[#0B4F6C]" />
                            <span>Recent HIPAA Audit Logs</span>
                          </h3>
                          <p className="text-xs text-slate-500">Immutable PHI access &amp; admin action trail</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                          HIPAA Logged
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {auditEvents.slice(0, 4).map((a, idx) => (
                          <div key={idx} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-start gap-2.5 text-xs">
                            <ShieldCheck className="w-4 h-4 text-[#0F766E] mt-0.5 flex-shrink-0" />
                            <div>
                              <span className="text-slate-800 block font-semibold">{a.text}</span>
                              <span className="text-[11px] text-slate-400 block mt-0.5 tabular-nums">{a.time} • Actor: {a.role}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <button onClick={() => setActiveNav('Audit Logs')} className="text-xs font-bold text-[#0F766E] hover:underline block">
                        View full HIPAA &amp; HITECH audit log →
                      </button>
                    </div>

                    {/* Specialty Directory Management */}
                    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E2E8F0] shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                            <Stethoscope className="w-4 h-4 text-[#0F766E]" />
                            <span>Specialty Directory Management</span>
                          </h3>
                          <p className="text-xs text-slate-500">Enable US clinical specialties and base copay rates ($ USD)</p>
                        </div>
                      </div>

                      <form onSubmit={handleAddSpecialty} className="flex gap-2">
                        <input
                          type="text"
                          value={newSpecialtyName}
                          onChange={(e) => setNewSpecialtyName(e.target.value)}
                          placeholder="Add US specialty (e.g. Endocrinology)..."
                          className="flex-1 px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs font-semibold text-slate-800"
                        />
                        <button
                          type="submit"
                          className="px-3.5 py-2 bg-[#0B4F6C] hover:bg-[#083D54] text-white rounded-xl text-xs font-bold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </button>
                      </form>

                      <div className="space-y-2">
                        {specialtiesDirectory.map((sp) => (
                          <div key={sp.id} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between text-xs">
                            <div>
                              <span className="font-bold text-slate-900 block">{sp.name}</span>
                              <span className="text-[11px] text-slate-500 tabular-nums">
                                {sp.activeProviders} providers • Base fee ${sp.baseCopayUsd} USD
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleSpecialty(sp.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                                sp.enabled
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                              }`}
                            >
                              {sp.enabled ? 'Active' : 'Paused'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* ══════════════════════════════════════════════════════════
                2. DOCTORS TAB (Pending Details + All Platform Doctors)
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Doctors' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Stethoscope className="w-5 h-5 text-teal-700" />
                      <span>Doctor Verification & Clinical Roster</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Inspect credentials, approve new physicians, and manage all doctors on the platform</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>

                {/* Pending Applications with full details */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase">Pending Applications ({pendingDoctors.length})</h3>
                  {pendingDoctors.length === 0 && (
                    <div className="text-center py-6 text-slate-400 text-xs">
                      <Check className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
                      All pending applications have been reviewed.
                    </div>
                  )}
                  <div className="space-y-3">
                    {pendingDoctors.map(doc => (
                      <div key={doc.id} className="p-4 bg-slate-50 border border-slate-200/70 rounded-xl space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex items-start space-x-3">
                            <div className="w-11 h-11 rounded-full bg-teal-700 text-white flex items-center justify-center font-bold text-xs flex-shrink-0">{doc.initials}</div>
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-sm text-slate-900">{doc.name}</span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">{doc.status}</span>
                                <span className="text-[10px] text-slate-400">• {doc.time}</span>
                              </div>
                              <span className="text-xs text-teal-700 font-semibold block">
                                {doc.dept} • {doc.qualifications} • Passed Out: {doc.passedOutYear}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 self-end sm:self-start">
                            <button onClick={() => setSelectedDoctorDetail(doc)} className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold flex items-center space-x-1">
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Details</span>
                            </button>
                            <button onClick={() => handleApproveDoctor(doc.id)} className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm">Approve Doctor</button>
                            <button onClick={() => handleRejectDoctor(doc.id)} className="px-3.5 py-1.5 border border-slate-300 hover:bg-red-50 hover:text-red-700 text-slate-700 rounded-xl text-xs font-bold">Reject</button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200/60">
                          <div className="flex items-center space-x-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                            <span>License / NPI: <strong className="text-slate-900 tabular-nums">{doc.license}</strong></span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <FileCheck2 className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                            <span>State Board: <strong className="text-slate-900">{doc.council}</strong></span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <Award className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                            <span>Experience: <strong className="text-slate-900">{doc.experience} yrs</strong></span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span className="truncate">{doc.email}</span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span>{doc.phone}</span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span>Languages: <strong className="text-slate-800">{doc.languages}</strong></span>
                          </div>
                        </div>

                        {doc.bio && (
                          <div className="text-xs text-slate-600 bg-white/90 px-3 py-2 rounded-xl border border-slate-200/60 leading-relaxed">
                            <span className="font-bold text-slate-800">Clinical Bio: </span>{doc.bio}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* All Platform Doctors Directory */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 uppercase">All Doctors on Platform ({filteredAllDoctors.length})</h3>
                      <p className="text-[11px] text-slate-400">Complete roster of verified, suspended, and reviewed physicians</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                        <input
                          ref={doctorSearchInputRef}
                          type="text"
                          value={doctorSearch}
                          onChange={(e) => setDoctorSearch(e.target.value)}
                          placeholder="Search doctor, specialty, license..."
                          className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs w-56 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>
                      <select
                        value={doctorStatusFilter}
                        onChange={(e) => setDoctorStatusFilter(e.target.value)}
                        className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                      >
                        <option value="All">All Status</option>
                        <option value="Verified">Verified</option>
                        <option value="Suspended">Suspended</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] text-slate-400 uppercase">
                          <th className="pb-2 font-bold">Doctor</th>
                          <th className="pb-2 font-bold">Specialty & Qualifications</th>
                          <th className="pb-2 font-bold">License / NPI</th>
                          <th className="pb-2 font-bold">Fee ($ USD)</th>
                          <th className="pb-2 font-bold">Consults / Rating</th>
                          <th className="pb-2 font-bold">Status</th>
                          <th className="pb-2 text-right font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredAllDoctors.map((doc) => (
                          <tr key={doc.id} className="hover:bg-slate-50">
                            <td className="py-3 pr-3">
                              <div className="flex items-center space-x-2.5">
                                <div className="w-8 h-8 rounded-full bg-teal-700 text-white font-bold text-[10px] flex items-center justify-center flex-shrink-0">{doc.initials}</div>
                                <div>
                                  <span className="font-bold text-slate-900 block">{doc.name}</span>
                                  <span className="text-[10px] text-slate-400">{doc.email}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-3">
                              <span className="font-semibold text-teal-800 block">{doc.dept}</span>
                              <span className="text-[10px] text-slate-500">{doc.qualifications} • {doc.experience} yrs</span>
                            </td>
                            <td className="py-3 pr-3">
                              <span className="font-bold text-slate-700 block">{doc.license}</span>
                              <span className="text-[10px] text-slate-400">{doc.council}</span>
                            </td>
                            <td className="py-3 pr-3 font-black text-slate-900 tabular-nums">${doc.fee}</td>
                            <td className="py-3 pr-3 text-slate-600">
                              <span className="font-bold">{doc.consultations}</span> • {doc.rating ? `${doc.rating}★` : 'New'}
                            </td>
                            <td className="py-3 pr-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                doc.status === 'Verified' ? 'bg-emerald-100 text-emerald-800' :
                                doc.status === 'Suspended' ? 'bg-amber-100 text-amber-800' :
                                'bg-red-100 text-red-800'
                              }`}>{doc.status}</span>
                            </td>
                            <td className="py-3 text-right space-x-2 whitespace-nowrap">
                              <button onClick={() => setSelectedDoctorDetail(doc)} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold">
                                Details
                              </button>
                              {doc.status !== 'Rejected' && (
                                <button
                                  onClick={() => handleToggleDoctorStatus(doc.id)}
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                    doc.status === 'Verified'
                                      ? 'bg-red-50 text-red-700 hover:bg-red-100'
                                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  }`}
                                >
                                  {doc.status === 'Verified' ? 'Suspend' : 'Activate'}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                3. PATIENTS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Patients' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Users className="w-5 h-5 text-teal-700" />
                      <span>Registered Patients Registry</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">{patientsRegistry.length} registered patient accounts under HIPAA &amp; HITECH privacy guidelines</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowAddPatientModal(true)}
                      className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Patient</span>
                    </button>
                    <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Active Patients', value: String(patientsRegistry.filter(p => p.status === 'Active').length), color: 'teal' },
                    { label: 'Pending ID Verification', value: String(patientsRegistry.filter(p => p.status === 'Pending Verification').length), color: 'amber' },
                    { label: 'Suspended', value: String(patientsRegistry.filter(p => p.status === 'Suspended').length), color: 'red' },
                  ].map((s, i) => (
                    <div key={i} className="p-4 rounded-2xl border bg-white shadow-sm">
                      <span className={`text-[10px] font-bold block uppercase ${s.color === 'teal' ? 'text-teal-700' : s.color === 'amber' ? 'text-amber-700' : 'text-red-700'}`}>{s.label}</span>
                      <span className={`text-3xl font-black block mt-1 ${s.color === 'teal' ? 'text-teal-800' : s.color === 'amber' ? 'text-amber-800' : 'text-red-800'}`}>{s.value}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                        placeholder="Search by patient name, ID, phone, condition..."
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['All', 'Active', 'Pending Verification', 'Suspended'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setPatientStatusFilter(st)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                            patientStatusFilter === st
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] text-slate-400 uppercase">
                          <th className="pb-2 font-bold">Patient</th>
                          <th className="pb-2 font-bold">Contact</th>
                          <th className="pb-2 font-bold">Age / Blood</th>
                          <th className="pb-2 font-bold">Conditions</th>
                          <th className="pb-2 font-bold">Visits</th>
                          <th className="pb-2 font-bold">Status</th>
                          <th className="pb-2 text-right font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredPatients.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="py-3 pr-3">
                              <div className="flex items-center space-x-2.5">
                                <div className="w-8 h-8 rounded-full bg-teal-700 text-white font-bold text-[10px] flex items-center justify-center flex-shrink-0">{p.initials}</div>
                                <div>
                                  <span className="font-bold text-slate-900 block">{p.name}</span>
                                  <span className="text-[10px] text-slate-400">{p.id} • {p.city}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-3 text-slate-600">
                              <span className="block">{p.phone}</span>
                              <span className="text-[10px] text-slate-400">{p.email}</span>
                            </td>
                            <td className="py-3 pr-3">
                              <span className="font-semibold text-slate-800 block">{p.age} yrs • {p.gender}</span>
                              <span className="text-[10px] font-bold text-rose-700">Blood: {p.bloodGroup}</span>
                            </td>
                            <td className="py-3 pr-3 text-slate-600">{p.conditions}</td>
                            <td className="py-3 pr-3 font-bold text-slate-800">{p.appointmentsCount}</td>
                            <td className="py-3 pr-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                p.status === 'Active' ? 'bg-emerald-100 text-emerald-800' :
                                p.status === 'Pending Verification' ? 'bg-amber-100 text-amber-800' :
                                'bg-red-100 text-red-800'
                              }`}>{p.status}</span>
                            </td>
                            <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                              <button onClick={() => setSelectedPatientDetail(p)} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold">
                                View
                              </button>
                              {p.status === 'Pending Verification' && (
                                <button onClick={() => handleTogglePatientStatus(p.id, 'Active')} className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold">
                                  Verify
                                </button>
                              )}
                              <button
                                onClick={() => handleTogglePatientStatus(p.id)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                  p.status === 'Active' ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                {p.status === 'Active' ? 'Suspend' : 'Activate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                US HEALTH INSURANCE CARD VERIFICATION TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Insurance Verification' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <CreditCard className="w-5 h-5 text-[#0F766E]" />
                      <span>Patient Health Insurance Verification (PPO / HMO / Medicare)</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Review patient-uploaded US health insurance cards, inspect policy details, and verify or reject with a reason
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={loadAdminCmchis}
                      className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold"
                    >
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveNav('Dashboard')}
                      className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
                    >
                      ← Back
                    </button>
                  </div>
                </div>

                {cmchisNotice && (
                  <div role="status" className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>{cmchisNotice}</span>
                  </div>
                )}
                {cmchisError && (
                  <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs font-bold flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <span>{cmchisError}</span>
                  </div>
                )}

                <div className="flex gap-2">
                  {['all', 'pending', 'verified', 'rejected'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCmchisFilter(st)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize border ${
                        cmchisFilter === st
                          ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {cmchisCards.filter((c) => cmchisFilter === 'all' || c.verification_status === cmchisFilter).length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center text-xs text-slate-500">
                    No patient health insurance cards found for this filter.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {cmchisCards
                      .filter((c) => cmchisFilter === 'all' || c.verification_status === cmchisFilter)
                      .map((card) => (
                        <div key={card.id} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[10px] font-bold text-[#0F766E] uppercase tracking-wider block">
                                {card.scheme_name || 'US Health Insurance'}
                              </span>
                              <h3 className="text-sm font-bold text-slate-900">{card.cardholder_name}</h3>
                              <p className="text-[11px] text-slate-500">
                                Patient: {card.patient_name || card.cardholder_name} • Member ID: <strong className="font-mono text-slate-800 tabular-nums">{card.card_number_masked}</strong>
                              </p>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                card.verification_status === 'verified'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : card.verification_status === 'rejected'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {card.verification_status}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <div>
                              <span className="text-slate-400 block">Group Number</span>
                              <span className="font-mono font-semibold text-slate-700 tabular-nums">{card.family_card_number_masked || '—'}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block">Uploaded / Expiry</span>
                              <span className="font-semibold text-slate-700 tabular-nums">
                                {new Date(card.updated_at || card.created_at).toLocaleDateString('en-US')}
                                {card.expiry_date ? ` • Exp ${card.expiry_date}` : ''}
                              </span>
                            </div>
                          </div>

                          {card.rejection_reason && (
                            <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                              <strong>Rejection Reason:</strong> {card.rejection_reason}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleOpenCmchisPreview(card)}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center space-x-1.5"
                            >
                              <Eye className="w-3.5 h-3.5 text-teal-700" />
                              <span>View Uploaded Card</span>
                            </button>

                            <div className="flex items-center space-x-2">
                              <button
                                type="button"
                                onClick={() => handleVerifyCmchis(card)}
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center space-x-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Verify</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCmchisRejectTarget(card);
                                  setCmchisRejectReason(card.rejection_reason || '');
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold flex items-center space-x-1"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                4. APPOINTMENTS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Appointments' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Calendar className="w-5 h-5 text-teal-700" />
                      <span>Today&apos;s & Platform Appointments</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Manage today&apos;s consultations, patient bookings, and live visit statuses</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowAddAppointmentModal(true)}
                      className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Schedule Appointment</span>
                    </button>
                    <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Today', value: String(todaysAppointments.length), color: 'teal' },
                    { label: 'Completed', value: String(adminAppointments.filter(a => a.status === 'Completed').length), color: 'emerald' },
                    { label: 'Confirmed / Ongoing', value: String(adminAppointments.filter(a => ['Confirmed', 'In Progress'].includes(a.status)).length), color: 'sky' },
                    { label: 'Cancelled', value: String(adminAppointments.filter(a => a.status === 'Cancelled').length), color: 'red' },
                  ].map((s, i) => (
                    <div key={i} className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">{s.label}</span>
                      <span className={`text-2xl font-black block mt-0.5 ${s.color === 'teal' ? 'text-teal-700' : s.color === 'emerald' ? 'text-emerald-700' : s.color === 'sky' ? 'text-sky-700' : 'text-red-700'}`}>{s.value}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={appointmentSearch}
                        onChange={(e) => setAppointmentSearch(e.target.value)}
                        placeholder="Search by ID, patient, doctor, specialty..."
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['All', 'Today', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setAppointmentStatusFilter(st)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                            appointmentStatusFilter === st
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {filteredAppointments.map((apt) => (
                      <div key={apt.id} className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-mono font-bold text-slate-500">{apt.id}</span>
                            <span className="font-bold text-xs text-slate-900">{apt.patientName}</span>
                            <span className="text-[10px] text-slate-400">({apt.patientId})</span>
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              apt.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                              apt.status === 'In Progress' ? 'bg-sky-100 text-sky-800' :
                              apt.status === 'Cancelled' ? 'bg-red-100 text-red-800' :
                              'bg-teal-100 text-teal-800'
                            }`}>{apt.status}</span>
                          </div>
                          <p className="text-xs font-semibold text-teal-700">
                            {apt.doctorName} • {apt.speciality}
                          </p>
                          <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-3">
                            <span>{apt.date}</span>
                            <span>{apt.startTime} - {apt.endTime}</span>
                            <span>Mode: {apt.mode}</span>
                            <span className="font-bold text-slate-800 tabular-nums">Fee: ${apt.fee}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => setSelectedAppointmentDetail(apt)}
                            className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
                          >
                            View Details
                          </button>
                          {['Confirmed', 'In Progress'].includes(apt.status) && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleUpdateAppointmentStatus(apt.id, 'Completed')}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
                              >
                                Complete
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateAppointmentStatus(apt.id, 'Cancelled')}
                                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                5. PAYMENTS & REFUNDS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Payments & Refunds' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <CreditCard className="w-5 h-5 text-teal-700" />
                      <span>Payments, Settlements & Refunds</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Platform financial settlement logs and escrow payouts</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-2.5">
                  {transactions.map(t => (
                    <div key={t.id} className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl flex items-center justify-between">
                      <div>
                        <span className="font-bold text-xs text-slate-900 block">{t.id} — {t.patient}</span>
                        <span className="text-[10px] text-slate-400">Doctor: {t.doctor} • Apt: {t.apt} • {t.date}</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className={`text-xs font-black ${t.amount.startsWith('+') ? 'text-emerald-700' : 'text-red-600'}`}>{t.amount}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${t.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>{t.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                6. COMPLAINTS & SUPPORT TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Complaints & Support' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <MessageSquare className="w-5 h-5 text-teal-700" />
                      <span>Complaints & Support Inbox</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">{complaints.filter(c => c.status !== 'Resolved').length} open tickets requiring attention</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-2.5">
                  {complaints.map(c => (
                    <div key={c.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        <AlertCircle className={`w-5 h-5 flex-shrink-0 ${c.priority === 'High' ? 'text-red-500' : c.priority === 'Medium' ? 'text-amber-500' : 'text-slate-400'}`} />
                        <div>
                          <span className="font-bold text-slate-900 block">{c.id}: {c.title}</span>
                          <span className="text-[10px] text-slate-500">{c.patient} • Doctor: {c.doctor} • {c.time}</span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 flex-shrink-0">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          c.status === 'Open' ? 'bg-red-100 text-red-800' :
                          c.status === 'In Review' ? 'bg-amber-100 text-amber-800' :
                          'bg-emerald-100 text-emerald-800'
                        }`}>{c.status}</span>
                        {c.status !== 'Resolved' && (
                          <button onClick={() => { setComplaints((items) => items.map((item) => item.id === c.id ? { ...item, status: 'Resolved' } : item)); setAuditEvents((items) => [{ text: `Support ticket ${c.id} resolved`, time: 'Just now', role: 'Admin' }, ...items]); }} className="px-3 py-1 bg-teal-600 text-white rounded-lg text-xs font-bold">Resolve</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                7. AUDIT LOGS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Audit Logs' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <FileCheck2 className="w-5 h-5 text-teal-700" />
                      <span>Platform Audit Logs</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">HIPAA &amp; HITECH Act compliance security trail</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-2.5">
                  {auditEvents.map((a, i) => (
                    <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        <ShieldCheck className="w-5 h-5 text-teal-600 flex-shrink-0" />
                        <span className="font-medium text-slate-800">{a.text}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 flex-shrink-0 ml-4">{a.time} • Role: {a.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                8. USER MANAGEMENT TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'User Management' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <UserCog className="w-5 h-5 text-teal-700" />
                      <span>Platform Users & Access Control</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Manage system access roles (Admin, Doctor, Patient, Finance)</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] text-slate-400 uppercase">
                          <th className="pb-2 font-bold">User</th>
                          <th className="pb-2 font-bold">Role</th>
                          <th className="pb-2 font-bold">Email</th>
                          <th className="pb-2 font-bold">Status</th>
                          <th className="pb-2 font-bold">Joined</th>
                          <th className="pb-2 text-right font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {usersList.map(u => (
                          <tr key={u.id} className="hover:bg-slate-50">
                            <td className="py-3 flex items-center space-x-2.5">
                              <div className="w-8 h-8 rounded-full bg-teal-700 text-white font-bold text-xs flex items-center justify-center">{u.initials}</div>
                              <span className="font-bold text-slate-900">{u.name}</span>
                            </td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${u.roleClass}`}>{u.role}</span>
                            </td>
                            <td className="py-3 text-slate-500">{u.email}</td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${u.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{u.status}</span>
                            </td>
                            <td className="py-3 text-slate-400">{u.date}</td>
                            <td className="py-3 text-right space-x-1.5">
                              <button onClick={() => openUserEditor(u)} className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200">Edit</button>
                              <button onClick={() => handleToggleUserStatus(u.id)} className={`px-2 py-1 rounded-lg text-[10px] font-bold ${u.status === 'Active' ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>
                                {u.status === 'Active' ? 'Suspend' : 'Reactivate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                9. HEALTH PACKAGES TAB (New — Apollo/Practo inspired)
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Health Packages' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Package className="w-5 h-5 text-teal-700" />
                      <span>Health Packages Management</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Manage diagnostic &amp; wellness packages with $ USD pricing</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button onClick={() => openPackageEditor()} className="px-3 py-1.5 bg-[#0F766E] hover:bg-[#0B4F6C] text-white rounded-xl text-xs font-bold">+ Add Package</button>
                    <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                  </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Active Packages', value: healthPackages.filter(p => p.status === 'Active').length, color: 'teal' },
                    { label: 'Total Bookings', value: healthPackages.reduce((s, p) => s + p.bookings, 0).toLocaleString(), color: 'sky' },
                    { label: 'Package Revenue', value: '$94,200', color: 'emerald' },
                  ].map((s, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                      <span className={`text-[10px] font-bold uppercase block ${s.color === 'teal' ? 'text-teal-700' : s.color === 'sky' ? 'text-sky-700' : 'text-emerald-700'}`}>{s.label}</span>
                      <span className={`text-2xl font-black block mt-1 ${s.color === 'teal' ? 'text-teal-800' : s.color === 'sky' ? 'text-sky-800' : 'text-emerald-800'}`}>{s.value}</span>
                    </div>
                  ))}
                </div>

                {/* Package Table */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <div className="space-y-3">
                    {healthPackages.map(pkg => (
                      <div key={pkg.id} className="p-4 bg-slate-50 border border-slate-200/70 rounded-xl flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center">
                            {pkg.icon === 'activity' && <Activity className="w-5 h-5 text-teal-700" />}
                            {pkg.icon === 'heart' && <Heart className="w-5 h-5 text-rose-600" />}
                            {pkg.icon === 'zap' && <Zap className="w-5 h-5 text-amber-600" />}
                            {pkg.icon === 'shield' && <ShieldCheck className="w-5 h-5 text-sky-600" />}
                            {pkg.icon === 'star' && <Star className="w-5 h-5 text-purple-600" />}
                          </div>
                          <div>
                            <span className="font-bold text-sm text-slate-900 block">{pkg.name}</span>
                            <span className="text-[10px] text-slate-500">{pkg.tests} tests • {pkg.category} • {pkg.bookings} bookings</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-6">
                          <div className="text-right">
                            <span className="text-sm font-black text-teal-700 block tabular-nums">${pkg.price.toLocaleString()}</span>
                            <span className="text-[10px] text-slate-400 line-through tabular-nums">${pkg.originalPrice.toLocaleString()}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${pkg.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{pkg.status}</span>
                          <button
                            onClick={() => handleTogglePackage(pkg.id)}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${pkg.status === 'Active' ? 'bg-teal-600' : 'bg-slate-300'}`}
                          >
                            <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${pkg.status === 'Active' ? 'translate-x-4' : 'translate-x-1'}`} />
                          </button>
                          <button aria-label={`Edit ${pkg.name}`} onClick={() => openPackageEditor(pkg)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600">
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                10. REVENUE ANALYTICS TAB (New)
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Revenue Analytics' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <BarChart2 className="w-5 h-5 text-teal-700" />
                      <span>Revenue Analytics</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Monthly revenue, consultation volume, and financial trends</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Revenue MTD', value: '$48,920', trend: '+6.2%', color: 'emerald' },
                    { label: 'Consultations MTD', value: '1,024', trend: '+9.4%', color: 'teal' },
                    { label: 'Avg. Per Consultation', value: '$47.78', trend: '+2.1%', color: 'sky' },
                    { label: 'Refund Rate', value: '3.2%', trend: '-0.8%', color: 'rose' },
                  ].map((kpi, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">{kpi.label}</span>
                      <span className="text-2xl font-black text-slate-900 block mt-1">{kpi.value}</span>
                      <span className={`text-[10px] font-bold block mt-1 ${
                        kpi.color === 'emerald' ? 'text-emerald-600' :
                        kpi.color === 'teal' ? 'text-teal-600' :
                        kpi.color === 'sky' ? 'text-sky-600' :
                        'text-rose-600'
                      }`}>{kpi.trend} vs last month</span>
                    </div>
                  ))}
                </div>

                {/* Bar Chart */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Monthly Revenue (Last 6 Months)</h3>
                      <p className="text-[10px] text-slate-400 mt-0.5">Platform gross revenue before commission deductions</p>
                    </div>
                    <span className="text-[10px] text-teal-700 font-bold tabular-nums">Total: $241,770</span>
                  </div>
                  <div className="flex items-end space-x-3 h-40">
                    {revenueData.map((d, i) => {
                      const pct = Math.round((d.amount / maxRevenue) * 100);
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center space-y-1">
                          <span className="text-[9px] text-slate-500 font-bold tabular-nums">${(d.amount / 1000).toFixed(1)}k</span>
                          <div className="w-full flex items-end justify-center" style={{ height: '100px' }}>
                            <div
                              className="w-full rounded-t-lg bg-teal-600 hover:bg-teal-700 transition-colors cursor-pointer"
                              style={{ height: `${pct}%`, minHeight: '8px' }}
                              title={`${d.month}: $${d.amount.toLocaleString()}`}
                            ></div>
                          </div>
                          <span className="text-[10px] text-slate-500 font-semibold">{d.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Revenue by Category */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-4">Revenue by Specialty</h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Cardiology', pct: 32, amount: '$15,654' },
                      { label: 'Dermatology', pct: 24, amount: '$11,741' },
                      { label: 'Internal Medicine', pct: 20, amount: '$9,784' },
                      { label: 'Pediatrics', pct: 15, amount: '$7,338' },
                      { label: 'Neurology', pct: 9, amount: '$4,403' },
                    ].map((row, i) => (
                      <div key={i} className="flex items-center space-x-3 text-xs">
                        <span className="w-32 text-slate-700 font-semibold flex-shrink-0">{row.label}</span>
                        <div className="flex-1 bg-slate-100 rounded-full h-2">
                          <div className="bg-teal-600 h-2 rounded-full" style={{ width: `${row.pct}%` }}></div>
                        </div>
                        <span className="w-16 text-right text-slate-500 font-bold flex-shrink-0">{row.amount}</span>
                        <span className="w-8 text-right text-teal-700 font-bold flex-shrink-0">{row.pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                11. DOCTOR PERFORMANCE TAB (New)
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Doctor Performance' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Star className="w-5 h-5 text-teal-700" />
                      <span>Doctor Performance Metrics</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Consultation ratings, response times, and revenue contribution</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] text-slate-400 uppercase">
                          <th className="pb-2 font-bold">Doctor</th>
                          <th className="pb-2 font-bold">Specialty</th>
                          <th className="pb-2 font-bold">Consultations</th>
                          <th className="pb-2 font-bold">Rating</th>
                          <th className="pb-2 font-bold">Revenue</th>
                          <th className="pb-2 font-bold">Avg Response</th>
                          <th className="pb-2 font-bold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {doctorPerformance.map(doc => (
                          <tr key={doc.id} className="hover:bg-slate-50">
                            <td className="py-3 flex items-center space-x-2.5">
                              <div className="w-8 h-8 rounded-full bg-teal-700 text-white font-bold text-xs flex items-center justify-center">{doc.initials}</div>
                              <span className="font-bold text-slate-900">{doc.name}</span>
                            </td>
                            <td className="py-3 text-slate-500">{doc.dept}</td>
                            <td className="py-3 font-bold text-slate-800">{doc.consultations}</td>
                            <td className="py-3">
                              <span className="flex items-center space-x-1">
                                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                <span className="font-bold text-slate-800">{doc.rating}</span>
                              </span>
                            </td>
                            <td className="py-3 font-bold text-emerald-700 tabular-nums">${doc.revenue.toLocaleString()}</td>
                            <td className="py-3 text-slate-500">{doc.responseTime}</td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                doc.status === 'Top Performer' ? 'bg-teal-100 text-teal-800' :
                                doc.status === 'Active' ? 'bg-emerald-100 text-emerald-800' :
                                'bg-amber-100 text-amber-800'
                              }`}>{doc.status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Top Performer Card */}
                <div className="bg-gradient-to-r from-teal-700 to-teal-500 rounded-2xl p-5 text-white">
                  <div className="flex items-center space-x-3">
                    <Award className="w-8 h-8 text-amber-300" />
                    <div>
                      <span className="text-xs font-bold text-teal-200 uppercase tracking-wider block">Top Performer This Month</span>
                      <span className="text-lg font-black">Dr. Emily Carter — Cardiology</span>
                      <span className="text-xs text-teal-100 block mt-0.5 tabular-nums">142 consultations • 4.9★ rating • $18,540 revenue generated</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                12. SETTINGS TAB
            ══════════════════════════════════════════════════════════ */}
            {activeNav === 'Settings' && (
              <div className="space-y-6 max-w-4xl">
                <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <Settings className="w-6 h-6 text-teal-700" />
                      <span>Platform Operations & System Settings</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">Configure platform revenue commission, regulatory compliance, and security</p>
                  </div>
                  <button onClick={() => setActiveNav('Dashboard')} className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold">← Back</button>
                </div>

                {savedSettings && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Admin platform settings saved and applied system-wide!</span>
                  </div>
                )}

                <form onSubmit={handleSaveSettings} className="space-y-5">
                  {/* General Settings */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                      <Settings className="w-4 h-4 text-teal-700" />
                      <span>General Platform Parameters</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Platform Brand Title</label>
                        <input
                          type="text"
                          value={platformName}
                          onChange={e => setPlatformName(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Platform Commission Rate (%)</label>
                        <input
                          type="number"
                          value={commissionRate}
                          onChange={e => setCommissionRate(e.target.value)}
                          min="0"
                          max="100"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                        <p className="text-[10px] text-slate-400 mt-1">Current effective rate: {commissionRate}% deducted from each consultation payout</p>
                      </div>
                    </div>
                  </div>

                  {/* Platform Toggles */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                      <Activity className="w-4 h-4 text-teal-700" />
                      <span>Platform Operational Controls</span>
                    </h3>
                    <ToggleSwitch
                      checked={autoVerifyDoctors}
                      onChange={setAutoVerifyDoctors}
                      label="Auto-Verify Doctors"
                      description="Automatically approve doctor applications with valid license numbers"
                    />
                    <ToggleSwitch
                      checked={maintenanceMode}
                      onChange={setMaintenanceMode}
                      label="Maintenance Mode"
                      description="Take platform offline for scheduled maintenance — patients will see maintenance page"
                    />
                  </div>

                  {/* Security Settings */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                      <Lock className="w-4 h-4 text-teal-700" />
                      <span>Security &amp; HIPAA PHI Data Isolation</span>
                    </h3>
                    <ToggleSwitch
                      checked={twoFactorAuth}
                      onChange={setTwoFactorAuth}
                      label="Enforce 2-Factor Authentication (2FA)"
                      description="Require OTP code for all doctor and admin portal logins"
                    />
                    <div className="p-3 rounded-xl bg-teal-50 border border-teal-100 text-xs text-teal-800">
                      <span className="font-bold block">HIPAA &amp; HITECH Act Compliance</span>
                      <span className="text-teal-700 tabular-nums">Last audit: 11/14/2026 • Status: Compliant • Next review: 01/2027</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end space-x-3 pt-2">
                    <button type="button" onClick={() => setActiveNav('Dashboard')} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100">
                      Cancel
                    </button>
                    <button type="submit" className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center space-x-1.5">
                      <Check className="w-3.5 h-3.5" />
                      <span>Save Platform Settings</span>
                    </button>
                  </div>
                </form>

                {/* Help & Support Section (inside Settings) */}
                <section className="space-y-4 pt-2">
                  <div className="border-b border-slate-200 pb-3">
                    <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
                      <HelpCircle className="h-5 w-5 text-teal-700" />
                      Help & Support
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">System information and technical documentation</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                      <h4 className="text-xs font-bold text-slate-900 uppercase">Technical Stack</h4>
                      <div className="space-y-2 text-xs text-slate-600">
                        <div className="flex justify-between p-2 bg-slate-50 rounded-lg">
                          <span className="font-semibold">Backend</span>
                          <span>FastAPI Python 3.11 (Uvicorn)</span>
                        </div>
                        <div className="flex justify-between p-2 bg-slate-50 rounded-lg">
                          <span className="font-semibold">Database</span>
                          <span>PostgreSQL (Async)</span>
                        </div>
                        <div className="flex justify-between p-2 bg-slate-50 rounded-lg">
                          <span className="font-semibold">Frontend</span>
                          <span>React 18 + Tailwind CSS 3</span>
                        </div>
                        <div className="flex justify-between p-2 bg-slate-50 rounded-lg">
                          <span className="font-semibold">API Docs</span>
                          <span className="text-teal-700 font-bold">localhost:8000/docs</span>
                        </div>
                      </div>
                    </div>
                    <div className="bg-teal-700 p-5 rounded-2xl text-white space-y-3">
                      <h4 className="text-xs font-bold uppercase text-teal-200">System Status</h4>
                      <div className="space-y-2 text-xs">
                        {[
                          { label: 'API Server', status: 'Operational' },
                          { label: 'Database', status: 'Operational' },
                          { label: 'Video Service', status: 'Operational' },
                          { label: 'Payment Gateway', status: 'Operational' },
                        ].map((s, i) => (
                          <div key={i} className="flex justify-between items-center">
                            <span className="text-teal-100">{s.label}</span>
                            <span className="flex items-center space-x-1 font-bold text-emerald-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                              <span>{s.status}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}

          </div>
        </main>
      </div>

      {/* Doctor Details & Approval Modal */}
      {selectedDoctorDetail && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedDoctorDetail(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-teal-800 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center font-bold text-sm">
                  {selectedDoctorDetail.initials}
                </div>
                <div>
                  <h3 className="text-sm font-bold">{selectedDoctorDetail.name}</h3>
                  <p className="text-[11px] text-teal-200">{selectedDoctorDetail.dept} • {selectedDoctorDetail.status}</p>
                </div>
              </div>
              <button onClick={() => setSelectedDoctorDetail(null)} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs text-slate-700">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Qualifications</span><strong className="text-slate-900">{selectedDoctorDetail.qualifications}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Passed Out Year</span><strong className="text-slate-900">{selectedDoctorDetail.passedOutYear}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Medical License / NPI</span><strong>{selectedDoctorDetail.license}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">State Medical Board</span><strong>{selectedDoctorDetail.council}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Experience</span><strong>{selectedDoctorDetail.experience} years</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Languages</span><strong>{selectedDoctorDetail.languages}</strong></div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Contact</span>
                <p>{selectedDoctorDetail.email} • {selectedDoctorDetail.phone}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Clinical Bio</span>
                <p className="bg-slate-50 p-3 rounded-xl border border-slate-100">{selectedDoctorDetail.bio}</p>
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-2">
              {selectedDoctorDetail.status === 'Pending' && (
                <>
                  <button
                    onClick={() => handleRejectDoctor(selectedDoctorDetail.id)}
                    className="px-4 py-2 border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs font-bold"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleApproveDoctor(selectedDoctorDetail.id)}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold"
                  >
                    Approve Doctor
                  </button>
                </>
              )}
              <button
                onClick={() => setSelectedDoctorDetail(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Patient Details Modal */}
      {selectedPatientDetail && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedPatientDetail(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-teal-800 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">{selectedPatientDetail.name}</h3>
                <p className="text-[11px] text-teal-200">{selectedPatientDetail.id} • {selectedPatientDetail.status}</p>
              </div>
              <button onClick={() => setSelectedPatientDetail(null)} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs text-slate-700">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Age / Gender</span><strong>{selectedPatientDetail.age} yrs • {selectedPatientDetail.gender}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Blood Group</span><strong className="text-rose-700">{selectedPatientDetail.bloodGroup}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Phone</span><strong>{selectedPatientDetail.phone}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">City</span><strong>{selectedPatientDetail.city}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Allergies</span><strong>{selectedPatientDetail.allergies}</strong></div>
                <div><span className="text-[10px] font-bold text-slate-400 uppercase block">Conditions</span><strong>{selectedPatientDetail.conditions}</strong></div>
              </div>
              <p className="text-[11px] text-slate-500">Email: {selectedPatientDetail.email} • Total Visits: {selectedPatientDetail.appointmentsCount}</p>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-2">
              <button
                onClick={() => {
                  setNewAptForm((f) => ({ ...f, patientName: selectedPatientDetail.name }));
                  setSelectedPatientDetail(null);
                  setShowAddAppointmentModal(true);
                }}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold"
              >
                Schedule Visit
              </button>
              <button
                onClick={() => setSelectedPatientDetail(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Patient Modal */}
      {showAddPatientModal && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowAddPatientModal(false);
          }}
        >
          <form onSubmit={handleCreatePatient} className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-teal-800 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Register New Patient</h3>
              <button type="button" onClick={() => setShowAddPatientModal(false)} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Full Name *</label>
                <input required type="text" value={newPatientForm.name} onChange={(e) => setNewPatientForm(f => ({ ...f, name: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Email *</label>
                  <input required type="email" value={newPatientForm.email} onChange={(e) => setNewPatientForm(f => ({ ...f, email: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Phone *</label>
                  <input required type="tel" value={newPatientForm.phone} onChange={(e) => setNewPatientForm(f => ({ ...f, phone: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Age</label>
                  <input type="number" min="1" max="120" value={newPatientForm.age} onChange={(e) => setNewPatientForm(f => ({ ...f, age: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Gender</label>
                  <select value={newPatientForm.gender} onChange={(e) => setNewPatientForm(f => ({ ...f, gender: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl">
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Blood Group</label>
                  <select value={newPatientForm.bloodGroup} onChange={(e) => setNewPatientForm(f => ({ ...f, bloodGroup: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl">
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Allergies</label>
                  <input type="text" value={newPatientForm.allergies} onChange={(e) => setNewPatientForm(f => ({ ...f, allergies: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Conditions</label>
                  <input type="text" value={newPatientForm.conditions} onChange={(e) => setNewPatientForm(f => ({ ...f, conditions: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-2">
              <button type="button" onClick={() => setShowAddPatientModal(false)} className="px-4 py-2 border border-slate-200 bg-white rounded-xl text-xs font-bold text-slate-600">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold">Add Patient</button>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Appointment Modal */}
      {showAddAppointmentModal && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowAddAppointmentModal(false);
          }}
        >
          <form onSubmit={handleCreateAdminAppointment} className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-teal-800 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Schedule Platform Appointment</h3>
              <button type="button" onClick={() => setShowAddAppointmentModal(false)} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Patient</label>
                <select value={newAptForm.patientName} onChange={(e) => setNewAptForm(f => ({ ...f, patientName: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold">
                  {patientsRegistry.map(p => <option key={p.id} value={p.name}>{p.name} ({p.id})</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Doctor (Verified)</label>
                <select value={newAptForm.doctorName} onChange={(e) => setNewAptForm(f => ({ ...f, doctorName: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold">
                  {allDoctors.filter(d => d.status === 'Verified').map(d => (
                    <option key={d.id} value={d.name}>{d.name} — {d.dept} (${d.fee})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Date</label>
                  <input type="date" value={newAptForm.date} onChange={(e) => setNewAptForm(f => ({ ...f, date: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Start</label>
                  <input type="time" value={newAptForm.startTime} onChange={(e) => setNewAptForm(f => ({ ...f, startTime: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">End</label>
                  <input type="time" value={newAptForm.endTime} onChange={(e) => setNewAptForm(f => ({ ...f, endTime: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Mode & Notes</label>
                <div className="flex gap-2 mb-2">
                  {['Video', 'Audio'].map(m => (
                    <button key={m} type="button" onClick={() => setNewAptForm(f => ({ ...f, mode: m }))} className={`flex-1 py-1.5 rounded-xl font-bold border ${newAptForm.mode === m ? 'bg-teal-700 text-white border-teal-700' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{m}</button>
                  ))}
                </div>
                <input type="text" placeholder="Reason or notes..." value={newAptForm.notes} onChange={(e) => setNewAptForm(f => ({ ...f, notes: e.target.value }))} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-2">
              <button type="button" onClick={() => setShowAddAppointmentModal(false)} className="px-4 py-2 border border-slate-200 bg-white rounded-xl text-xs font-bold text-slate-600">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold">Schedule</button>
            </div>
          </form>
        </div>
      )}

      {/* Appointment Details Modal */}
      {selectedAppointmentDetail && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedAppointmentDetail(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-teal-800 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Appointment {selectedAppointmentDetail.id}</h3>
                <p className="text-[11px] text-teal-200">{selectedAppointmentDetail.status}</p>
              </div>
              <button onClick={() => setSelectedAppointmentDetail(null)} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-2.5 text-xs text-slate-700">
              <p><strong>Patient:</strong> {selectedAppointmentDetail.patientName} ({selectedAppointmentDetail.patientId})</p>
              <p><strong>Doctor:</strong> {selectedAppointmentDetail.doctorName} ({selectedAppointmentDetail.speciality})</p>
              <p><strong>Schedule:</strong> {selectedAppointmentDetail.date} • {selectedAppointmentDetail.startTime} - {selectedAppointmentDetail.endTime}</p>
              <p className="tabular-nums"><strong>Mode &amp; Fee:</strong> {selectedAppointmentDetail.mode} • ${selectedAppointmentDetail.fee}</p>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <strong className="block mb-0.5">Notes / Pre-visit Context:</strong>
                <span>{selectedAppointmentDetail.notes}</span>
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button onClick={() => setSelectedAppointmentDetail(null)} className="px-4 py-2 border border-slate-200 bg-white rounded-xl text-xs font-bold text-slate-700">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Insurance Preview Modal */}
      {cmchisPreviewCard && (
        <div
          className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleCloseCmchisPreview();
          }}
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            <div className="px-6 py-4 bg-[#0B4F6C] text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">{cmchisPreviewCard.scheme_name} — {cmchisPreviewCard.cardholder_name}</h3>
                <p className="text-[11px] text-teal-200 tabular-nums">{cmchisPreviewCard.card_number_masked}</p>
              </div>
              <button type="button" onClick={handleCloseCmchisPreview} className="p-1.5 rounded-xl hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-5 bg-slate-100 flex items-center justify-center">
              {cmchisPreviewAsset?.url ? (
                cmchisPreviewCard.mime_type === 'application/pdf' ? (
                  <iframe src={cmchisPreviewAsset.url} title="Patient Insurance Card PDF" className="w-full h-[60vh] rounded-xl bg-white border border-slate-200" />
                ) : (
                  <img src={cmchisPreviewAsset.url} alt="Uploaded health insurance card" className="max-w-full max-h-[60vh] rounded-xl object-contain bg-white shadow" />
                )
              ) : (
                <p className="text-xs text-slate-500">Loading US health insurance document...</p>
              )}
            </div>
            <div className="px-6 py-3 bg-white border-t border-slate-100 flex justify-end">
              <button type="button" onClick={handleCloseCmchisPreview} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Insurance Reject Modal */}
      {cmchisRejectTarget && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCmchisRejectTarget(null);
          }}
        >
          <form onSubmit={handleRejectCmchisSubmit} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Reject Health Insurance Card Upload</h3>
            <p className="text-xs text-slate-500">
              Policyholder: <strong>{cmchisRejectTarget.cardholder_name}</strong> (<span className="tabular-nums">{cmchisRejectTarget.card_number_masked}</span>)
            </p>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Rejection Reason *</label>
              <textarea
                required
                rows={3}
                value={cmchisRejectReason}
                onChange={(e) => setCmchisRejectReason(e.target.value)}
                placeholder="e.g. Uploaded insurance card image is blurry or Member ID mismatch."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setCmchisRejectTarget(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold">
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      )}

      {editingUser && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingUser(null); }}>
          <form onSubmit={handleSaveUser} className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between"><h3 className="text-base font-bold text-slate-900">Edit user</h3><button type="button" aria-label="Close edit user" onClick={() => setEditingUser(null)} className="rounded-lg p-1 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
            <label className="block text-xs font-semibold text-slate-600">Name<input required value={userEditForm.name} onChange={(event) => setUserEditForm((form) => ({ ...form, name: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label>
            <label className="block text-xs font-semibold text-slate-600">Email<input required type="email" value={userEditForm.email} onChange={(event) => setUserEditForm((form) => ({ ...form, email: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label>
            <label className="block text-xs font-semibold text-slate-600">Role<select value={userEditForm.role} onChange={(event) => setUserEditForm((form) => ({ ...form, role: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5"><option>Admin</option><option>Doctor</option><option>Patient</option><option>Finance</option></select></label>
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setEditingUser(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold">Cancel</button><button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white">Save changes</button></div>
          </form>
        </div>
      )}

      {showPackageEditor && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowPackageEditor(false); }}>
          <form onSubmit={handleSavePackage} className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between"><h3 className="text-base font-bold text-slate-900">{editingPackageId ? 'Edit health package' : 'Add health package'}</h3><button type="button" aria-label="Close package editor" onClick={() => setShowPackageEditor(false)} className="rounded-lg p-1 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
            <label className="block text-xs font-semibold text-slate-600">Package name<input required value={packageForm.name} onChange={(event) => setPackageForm((form) => ({ ...form, name: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label>
            <label className="block text-xs font-semibold text-slate-600">Category<input required value={packageForm.category} onChange={(event) => setPackageForm((form) => ({ ...form, category: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label>
            <div className="grid grid-cols-3 gap-3"><label className="text-xs font-semibold text-slate-600">Tests<input required min="1" type="number" value={packageForm.tests} onChange={(event) => setPackageForm((form) => ({ ...form, tests: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label><label className="text-xs font-semibold text-slate-600">Price<input required min="1" type="number" value={packageForm.price} onChange={(event) => setPackageForm((form) => ({ ...form, price: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label><label className="text-xs font-semibold text-slate-600">Original<input required min="1" type="number" value={packageForm.originalPrice} onChange={(event) => setPackageForm((form) => ({ ...form, originalPrice: event.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" /></label></div>
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowPackageEditor(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold">Cancel</button><button type="submit" className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white">Save package</button></div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminExactDashboard;
