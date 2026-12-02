import React, { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

export const CallToAction: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
    setEmail('');
  };

  return (
    <section id="cta" className="pb-20 sm:pb-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#171412] px-6 py-16 text-center shadow-2xl shadow-[#171412]/20 sm:px-12 sm:py-20">
          {/* Warm Terracotta & Gold ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 h-80 w-180 -translate-x-1/2 -translate-y-1/2 rounded-full bg-linear-to-r from-[#E85D3F]/35 via-[#D9822B]/25 to-[#2A6F5B]/25 blur-3xl"
          />

          <div className="relative mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#FFFDF9] sm:text-4xl lg:text-5xl">
              Ready to bring order to your week?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#B8AFA3]">
              Start organizing your work, classes, meetings, and personal goals in one
              calm workspace. Free to start—no credit card required.
            </p>

            {submitted ? (
              <div className="mx-auto mt-8 inline-flex items-center gap-2.5 rounded-xl border border-[#2A6F5B]/50 bg-[#2A6F5B]/20 px-5 py-3.5 text-sm font-medium text-[#7AD3B5]">
                <CheckCircle2 className="h-5 w-5 text-[#7AD3B5]" />
                <span>
                  Thanks! You&apos;re on the early-access list. We&apos;ll send your invite
                  soon.
                </span>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row"
              >
                <label htmlFor="cta-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="cta-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="flex-1 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-[#FFFDF9] placeholder:text-[#8C8275] focus:border-[#E85D3F] focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-[#E85D3F]/30"
                />
                <button
                  type="submit"
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#E85D3F] px-6 py-3 text-sm font-semibold text-[#FFFDF9] shadow-lg shadow-[#E85D3F]/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#D44A2C]"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </form>
            )}

            <p className="mt-4 font-mono text-xs text-[#8C8275]">
              Works seamlessly with Google Calendar · Free for students &amp; solo
              planners
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
