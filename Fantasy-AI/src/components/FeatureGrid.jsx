import React from 'react'
import FeatureCard from './FeatureCard'

/*
 * FeatureGrid — Displays pipeline nodes as a responsive scroll-snap
 * horizontal carousel on mobile and a grid on larger screens.
 */

export default function FeatureGrid({ features, onFeatureClick }) {
  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-slate-200 tracking-tight">
          Quick Actions
        </h3>
        <span className="text-[11px] text-slate-500 hidden sm:inline">
          Select a tool to start creating
        </span>
      </div>

      <div
        className="
          flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-hide
          sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 sm:overflow-visible sm:snap-none sm:pb-0
        "
      >
        {features.map((feat, index) => (
          <FeatureCard
            key={index}
            title={feat.title}
            desc={feat.desc}
            icon={feat.icon}
            color={feat.color}
            credits={feat.credits}
            onClick={() => onFeatureClick?.(feat)}
          />
        ))}
      </div>
    </section>
  )
}
