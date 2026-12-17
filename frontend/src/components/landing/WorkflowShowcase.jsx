import React, { useState } from 'react';
import { CheckCircle2, ClipboardCheck } from 'lucide-react';
import { WORKFLOW_TABS } from '../../data/landingContent';

export default function WorkflowShowcase() {
  const [activeTab, setActiveTab] = useState(WORKFLOW_TABS[0]);

  return (
    <section id="how-it-works" className="bg-[#041329] text-white py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div id="solutions" className="text-center max-w-3xl mx-auto mb-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-400">
            END-TO-END CLINICAL WORKFLOW
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-3 tracking-tight">
            From Emergency Check-In to Validated Care
          </h2>
          <p className="text-slate-400 mt-3 text-base">
            Explore how every department in HealthConnect stays synchronized in real time.
          </p>
        </div>

        {/* Content Grid: Left Vertical Tabs + Right Active Details */}
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Vertical Selector List */}
          <div className="lg:col-span-4 space-y-3">
            {WORKFLOW_TABS.map((tab) => {
              const isActive = tab.id === activeTab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab)}
                  className={`w-full text-left p-4 rounded-2xl border transition flex items-center gap-4 ${
                    isActive
                      ? 'bg-blue-600/20 border-blue-500 text-white shadow-lg'
                      : 'bg-white/[0.03] border-white/10 text-slate-400 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold ${
                      isActive ? 'bg-blue-600 text-white' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {tab.step}
                  </span>
                  <span className="font-semibold text-sm">{tab.tabTitle}</span>
                </button>
              );
            })}
          </div>

          {/* Right Column: Active Module Breakdown (Matches 0:40) */}
          <div className="lg:col-span-8 rounded-3xl bg-[#081C3A] border border-white/10 p-8 sm:p-10">
            <div className="grid md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-7 space-y-5">
                <p className="text-xs font-bold uppercase tracking-widest text-blue-400">
                  {activeTab.overline}
                </p>
                <h3 className="text-2xl sm:text-3xl font-bold text-white">
                  {activeTab.title}
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed">
                  {activeTab.description}
                </p>

                <ul className="space-y-3 pt-2">
                  {activeTab.bullets.map((point) => (
                    <li key={point} className="flex items-start gap-3 text-sm text-slate-200">
                      <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right Visual Status Card inside Navy Container */}
              <div className="md:col-span-5">
                <div className="rounded-2xl bg-[#041329] border border-blue-500/30 p-6 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                    <ClipboardCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase tracking-wider">
                      {activeTab.badgeTitle}
                    </p>
                    <p className="text-xl font-bold text-white mt-1">{activeTab.badgeValue}</p>
                    <p className="text-xs text-blue-300 mt-2">{activeTab.badgeSub}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}