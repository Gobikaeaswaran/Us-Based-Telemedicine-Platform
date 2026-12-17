import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowUpRight, Mail, PhoneCall } from 'lucide-react';

export default function LandingFooter({ onFindDoctors }) {
  return (
    <footer id="contact" className="border-t border-white/10 bg-[#1C0D36] pb-10 pt-14 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-6">
          <div className="space-y-4 sm:col-span-2 lg:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5" aria-label="TeleMedCare home">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D5CE5] text-white">
                <Activity className="h-5 w-5" />
              </span>
              <span className="text-xl font-black text-white">
                TeleMed<span className="text-blue-300">Care</span>
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-6 text-slate-300">
              Online access to clinician discovery, appointment tools, and connected care information.
            </p>
            <a href="mailto:support@telemedicare.com" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-200 transition hover:text-white">
              <Mail className="h-4 w-4" />
              support@telemedicare.com
            </a>
            <p className="flex items-start gap-2 text-xs leading-5 text-slate-400">
              <PhoneCall className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
              For emergencies in the United States, call 911. For a mental health crisis, call or text 988.
            </p>
          </div>

          <div>
            <h2 className="mb-4 text-sm font-bold text-white">Explore</h2>
            <ul className="space-y-3 text-sm text-slate-300">
              <li><a href="#about" className="transition hover:text-white">About Us</a></li>
              <li><a href="#services" className="transition hover:text-white">Healthcare Services</a></li>
              <li><a href="#specialties" className="transition hover:text-white">Specialties</a></li>
              <li><a href="#how-it-works" className="transition hover:text-white">How It Works</a></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-sm font-bold text-white">Patient Access</h2>
            <ul className="space-y-3 text-sm text-slate-300">
              <li>
                <button type="button" onClick={onFindDoctors} className="text-left transition hover:text-white">
                  Find a Doctor
                </button>
              </li>
              <li><Link to="/login" className="transition hover:text-white">Login</Link></li>
              <li><Link to="/register" className="transition hover:text-white">Register</Link></li>
              <li><a href="#faq" className="transition hover:text-white">Patient Support</a></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-sm font-bold text-white">Care Team</h2>
            <ul className="space-y-3 text-sm text-slate-300">
              <li><Link to="/login" className="transition hover:text-white">Provider Portal</Link></li>
              <li><a href="#services" className="transition hover:text-white">Platform Services</a></li>
              <li><a href="#how-it-works" className="transition hover:text-white">How It Works</a></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-sm font-bold text-white">Information</h2>
            <ul className="space-y-3 text-sm text-slate-300">
              <li>
                <a href="mailto:support@telemedicare.com?subject=Privacy%20Policy" className="transition hover:text-white">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="mailto:support@telemedicare.com?subject=Terms%20and%20Conditions" className="transition hover:text-white">
                  Terms &amp; Conditions
                </a>
              </li>
              <li>
                <a href="mailto:support@telemedicare.com" className="inline-flex items-center gap-1 transition hover:text-white">
                  Contact Support <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
            <p className="mt-4 text-xs leading-5 text-slate-400">
              Official social profiles are not configured in this project.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} TeleMedCare. All rights reserved.</span>
          <span>For urgent medical needs, call 911.</span>
        </div>
      </div>
    </footer>
  );
}
