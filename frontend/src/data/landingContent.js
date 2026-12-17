import {
  Activity,
  Baby,
  Bell,
  Bone,
  Brain,
  CalendarDays,
  FileHeart,
  FlaskConical,
  Headset,
  HeartHandshake,
  HeartPulse,
  LockKeyhole,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Video,
} from 'lucide-react';

export const SPECIALTIES = [
  { name: 'Cardiology', detail: 'Heart and vascular care', icon: HeartPulse },
  { name: 'Dermatology', detail: 'Skin, hair and nail care', icon: Sparkles },
  { name: 'Neurology', detail: 'Brain and nervous system care', icon: Brain },
  { name: 'Pediatrics', detail: 'Care for children and families', icon: Baby },
  { name: 'Orthopedics', detail: 'Bone, joint and muscle care', icon: Bone },
  { name: 'Gynecology', detail: "Women's health", icon: HeartHandshake },
  { name: 'General Medicine', detail: 'Everyday health concerns', icon: Stethoscope },
  { name: 'Psychiatry', detail: 'Mental and behavioral health', icon: Brain },
];

export const CARE_SERVICES = [
  {
    title: 'Virtual Doctor Consultation',
    detail: 'Explore clinician profiles and continue to the patient portal for care.',
    icon: Stethoscope,
  },
  {
    title: 'Video Consultation',
    detail: 'Connect through the consultation room when an online visit is scheduled.',
    icon: Video,
  },
  {
    title: 'Appointment Booking',
    detail: 'Review appointment options and manage requests through your account.',
    icon: CalendarDays,
  },
  {
    title: 'Digital Medical Records',
    detail: 'Access available care information from the authenticated patient portal.',
    icon: FileHeart,
  },
  {
    title: 'Laboratory Reports',
    detail: 'Review laboratory documents shared with your care team.',
    icon: FlaskConical,
  },
  {
    title: 'Prescription Management',
    detail: 'View prescription information connected to your care.',
    icon: Pill,
  },
  {
    title: 'Patient Health Monitoring',
    detail: 'Keep important care details available between appointments.',
    icon: HeartPulse,
  },
  {
    title: 'Healthcare Support',
    detail: 'Get help with account access, appointments, and using the platform.',
    icon: Headset,
  },
];

export const WORKFLOW_STEPS = [
  {
    id: 'account',
    step: '01',
    tabTitle: 'Create Your Account',
    overline: 'GET STARTED',
    title: 'Create Your Account',
    description:
      'Register with your details and verify your email before using patient features.',
    bullets: ['Register with your email address', 'Verify your email', 'Sign in securely'],
    cardLabel: 'Your first step',
    cardMetric: 'Create an account',
    cardSubtext: 'Registration and login are available from the portal.',
    icon: ShieldCheck,
  },
  {
    id: 'doctor',
    step: '02',
    tabTitle: 'Find Your Doctor',
    overline: 'EXPLORE CARE',
    title: 'Find Your Doctor',
    description:
      'Browse clinician profiles available in the provider directory and review their listed specialties.',
    bullets: ['Search by name or specialty', 'Review available profile details', 'Choose a clinician to continue'],
    cardLabel: 'Explore the directory',
    cardMetric: 'Find a doctor',
    cardSubtext: 'The directory displays clinician information supplied by the platform.',
    icon: Stethoscope,
  },
  {
    id: 'appointment',
    step: '03',
    tabTitle: 'Book Your Appointment',
    overline: 'PLAN YOUR VISIT',
    title: 'Book Your Appointment',
    description:
      'Continue to the patient portal to review appointment options and submit your request.',
    bullets: ['Review the available schedule', 'Select a suitable time', 'Confirm your appointment request'],
    cardLabel: 'Patient portal',
    cardMetric: 'Book an appointment',
    cardSubtext: 'Sign-in is required to manage a booking.',
    icon: CalendarDays,
  },
  {
    id: 'connect',
    step: '04',
    tabTitle: 'Connect Online',
    overline: 'YOUR VISIT',
    title: 'Connect Through Video Consultation',
    description:
      'Use your portal to access appointment information and connected care documents.',
    bullets: ['Join online consultations when available', 'Review your visit information', 'Keep care documents together'],
    cardLabel: 'Connected care',
    cardMetric: 'Online access',
    cardSubtext: 'Available features depend on your account and care team.',
    icon: Video,
  },
  {
    id: 'records',
    step: '05',
    tabTitle: 'Access Care Documents',
    overline: 'AFTER YOUR VISIT',
    title: 'Access Your Medical Reports',
    description:
      'Review medical documents and prescription information shared with your account through the patient portal.',
    bullets: ['Open available laboratory reports', 'Review prescription information', 'Return to your care details when needed'],
    cardLabel: 'Your patient portal',
    cardMetric: 'Care documents',
    cardSubtext: 'Available documents depend on your care team and account.',
    icon: FileHeart,
  },
];

export const HERO_PILLS = [
  {
    id: 'consultation',
    label: 'Online Consultations',
    badge: 'Care access',
    description: 'Explore online visit options when they are available.',
    metric: 'Online care',
    detail: 'Explore online visit options when they are available.',
  },
  {
    id: 'directory',
    label: 'Doctor Directory',
    badge: 'Provider profiles',
    description: 'Browse clinician profiles supplied by the provider directory.',
    metric: 'Find a doctor',
    detail: 'Browse clinician profiles supplied by the provider directory.',
  },
  {
    id: 'appointments',
    label: 'Appointments',
    badge: 'Patient portal',
    description: 'Review appointment options after signing in.',
    metric: 'Book a visit',
    detail: 'Review appointment options after signing in.',
  },
  {
    id: 'records',
    label: 'Connected Records',
    badge: 'Your account',
    description: 'Access available records and visit information through your account.',
    metric: 'Care records',
    detail: 'Access available records and visit information through your account.',
  },
];

export const WORKFLOW_TABS = WORKFLOW_STEPS.map((step) => ({
  ...step,
  badgeTitle: step.cardLabel,
  badgeValue: step.cardMetric,
  badgeSub: step.cardSubtext,
}));

export const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Find a Doctor', href: '#doctors' },
  { label: 'Specialties', href: '#specialties' },
  { label: 'Services', href: '#services' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'About Us', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

export const WHY_CHOOSE = [
  {
    title: 'Convenient online access',
    detail: 'Explore clinician profiles and continue to appointment tools online.',
    icon: CalendarDays,
  },
  {
    title: 'Verified provider profiles',
    detail: 'Review the qualifications and specialty details listed on provider profiles.',
    icon: Stethoscope,
  },
  {
    title: 'Secure medical records',
    detail: 'Access patient records through your authenticated account.',
    icon: LockKeyhole,
  },
  {
    title: 'Online consultations',
    detail: 'Connect through the consultation room when an online visit is scheduled.',
    icon: Video,
  },
  {
    title: 'Care access across devices',
    detail: 'Use the platform from a desktop, tablet, or mobile device.',
    icon: Activity,
  },
  {
    title: 'Patient-focused tools',
    detail: 'Appointments, prescriptions, and records are brought together in one portal.',
    icon: HeartHandshake,
  },
];

export const PLATFORM_EXPERIENCE = [
  {
    title: 'Email account verification',
    detail: 'Confirm your email address during account verification before using eligible patient features.',
    icon: LockKeyhole,
  },
  {
    title: 'Appointment notifications',
    detail: 'Review account notifications and appointment updates in the patient portal.',
    icon: Bell,
  },
  {
    title: 'Online consultation room',
    detail: 'Use the consultation room for scheduled online visits when enabled for your appointment.',
    icon: Video,
  },
  {
    title: 'Care documents in one place',
    detail: 'Access available prescriptions and laboratory information through your account.',
    icon: FileHeart,
  },
];

export const FAQ_ITEMS = [
  {
    question: 'How do I register?',
    answer:
      'Choose Get Started to open the existing registration page, complete the form, and follow the email verification instructions.',
  },
  {
    question: 'How can I book an appointment?',
    answer:
      'Find a clinician and continue to the patient portal. Sign-in is required to use patient booking features.',
  },
  {
    question: 'Can I consult a doctor online?',
    answer:
      'Yes. Browse verified provider profiles and follow the booking workflow. Online consultation tools are available when enabled for your scheduled visit.',
  },
  {
    question: 'How can I access my laboratory reports?',
    answer:
      'Sign in and open the patient portal area for laboratory documents shared with your account.',
  },
  {
    question: 'How do I connect with my doctor?',
    answer:
      'Use the consultation room for online visits when one is scheduled and enabled for your appointment.',
  },
  {
    question: 'How is my medical information protected?',
    answer:
      'Use your own account and do not share passwords or verification codes. Contact support for details about the platform’s current privacy and security practices.',
  },
];

export const CARE_FEATURES = WHY_CHOOSE;
