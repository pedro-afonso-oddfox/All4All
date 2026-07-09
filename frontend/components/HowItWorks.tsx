'use client';
import { useEffect, useState } from 'react';

const STEPS = [
  { icon: '📋', title: 'Organizations publish verified needs' },
  { icon: '🤖', title: 'AI understands those needs' },
  { icon: '🔍', title: 'The platform identifies matching people, skills and resources' },
  { icon: '🤝', title: 'The right people are connected' },
  { icon: '🚀', title: 'Collaboration begins' },
] as const;

const INTERVAL_MS = 2600;

export default function HowItWorks() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setActive((i) => (i + 1) % STEPS.length), INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  function select(i: number) {
    setActive(i);
  }

  return (
    <section className="max-w-5xl mx-auto px-4 py-16">
      <div className="text-center mb-10">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">How AllForAll works</h2>
        <p className="text-gray-500 max-w-xl mx-auto">
          No fundraising required — just verified needs, matched to the right people.
        </p>
      </div>

      {/* Desktop / tablet: horizontal stepper */}
      <div className="hidden sm:flex items-start">
        {STEPS.map((step, i) => (
          <div key={step.title} className="flex items-start flex-1 last:flex-none">
            <button
              onClick={() => select(i)}
              className="flex flex-col items-center text-center w-36 group"
              aria-current={active === i}
            >
              <span
                className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl border-2 transition-all duration-500 ${
                  active === i
                    ? 'bg-linear-to-br from-orange-500 to-teal-500 border-transparent text-white scale-110 shadow-lg'
                    : active > i
                    ? 'bg-teal-50 border-teal-200 text-teal-600'
                    : 'bg-white border-gray-200 text-gray-400 group-hover:border-gray-300'
                }`}
              >
                {step.icon}
              </span>
              <p
                className={`mt-3 text-xs font-medium leading-snug transition-colors ${
                  active === i ? 'text-gray-900' : 'text-gray-400'
                }`}
              >
                {step.title}
              </p>
            </button>
            {i < STEPS.length - 1 && (
              <div className="flex-1 h-14 flex items-center px-1">
                <div className="w-full h-0.5 rounded-full bg-gray-200 relative overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-linear-to-r from-orange-400 to-teal-500 rounded-full transition-all duration-500"
                    style={{ width: active > i ? '100%' : '0%' }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Mobile: vertical stepper */}
      <div className="sm:hidden space-y-0">
        {STEPS.map((step, i) => (
          <div key={step.title} className="flex gap-4">
            <div className="flex flex-col items-center">
              <button
                onClick={() => select(i)}
                className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-lg border-2 transition-all duration-500 ${
                  active === i
                    ? 'bg-linear-to-br from-orange-500 to-teal-500 border-transparent text-white shadow-md'
                    : active > i
                    ? 'bg-teal-50 border-teal-200 text-teal-600'
                    : 'bg-white border-gray-200 text-gray-400'
                }`}
              >
                {step.icon}
              </button>
              {i < STEPS.length - 1 && (
                <div className="w-0.5 flex-1 min-h-8 my-1 rounded-full bg-gray-200 relative overflow-hidden">
                  <div
                    className="absolute inset-x-0 top-0 bg-linear-to-b from-orange-400 to-teal-500 rounded-full transition-all duration-500"
                    style={{ height: active > i ? '100%' : '0%' }}
                  />
                </div>
              )}
            </div>
            <p
              className={`pb-8 pt-2 text-sm font-medium transition-colors ${
                active === i ? 'text-gray-900' : 'text-gray-400'
              }`}
            >
              {step.title}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
