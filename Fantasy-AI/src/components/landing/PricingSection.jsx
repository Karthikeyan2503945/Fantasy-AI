import React from 'react'
import { motion } from 'framer-motion'
import { Check, Coins, Sparkles, ArrowRight } from 'lucide-react'
import { PRICING_CONFIG } from '../../config/pricingConfig'

export default function PricingSection({ onBegin }) {
  return (
    <section
      id="pricing"
      className="landing-section relative overflow-hidden py-24 sm:py-28 lg:py-32 px-4 md:px-6 lg:px-8"
      aria-labelledby="pricing-heading"
    >
      {/* Subtle cosmic divider */}
      <div className="landing-section-divider" aria-hidden="true" />
      <div
        className="pointer-events-none absolute top-6 left-1/2 -translate-x-1/2 w-[500px] h-[200px] rounded-full opacity-10 blur-[40px]"
        style={{
          background:
            'radial-gradient(circle, rgba(168, 85, 247, 0.25) 0%, rgba(139, 92, 246, 0.18) 50%, transparent 75%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1400px] mx-auto">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.25, 0.1, 0.25, 1] }}
          className="text-center max-w-3xl mx-auto mb-10 lg:mb-14"
        >
          <div className="badge-pill mb-3">
            <Coins className="w-3.5 h-3.5 sparkle-icon" />
            <span>Credit-Based Plans</span>
          </div>

          <h2
            id="pricing-heading"
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.12]"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            More Creativity.{' '}
            <span className="landing-gradient-text">Less Complexity.</span>
          </h2>

          <p className="mt-2 text-[13px] sm:text-base md:text-[15px] text-white/55 leading-relaxed max-w-2xl mx-auto">
            Choose a plan that matches your creative ambitions.
          </p>
        </motion.div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-6 items-stretch max-w-5xl mx-auto">
          {PRICING_CONFIG.plans.map((plan, index) => {
            const isPopular = Boolean(plan.popular)

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.1,
                  ease: [0.25, 0.1, 0.25, 1],
                }}
                whileHover={{ y: -4 }}
                className={`relative flex flex-col justify-between min-h-full p-5 sm:p-6 rounded-20px transition-all duration-250 ${
                  isPopular
                    ? 'landing-glass-card-featured'
                    : 'landing-glass-card'
                }`}
              >
                {/* Most Popular Badge */}
                {plan.badge && (
                  <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10">
                    <span
                      className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-medium text-white tracking-wide shadow"
                      style={{
                        background:
                          'linear-gradient(135deg, #a855f7 0%, #d946ef 100%)',
                        boxShadow: '0 2px 12px rgba(217, 70, 239, 0.25)',
                      }}
                    >
                      <Sparkles className="w-3 h-3" />
                      {plan.badge}
                    </span>
                  </div>
                )}

                <div>
                  {/* Plan Tier Label & Name */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-bold uppercase tracking-[0.14em] text-purple-300/70">
                      {plan.tierLabel}
                    </span>
                    <span className="text-xs font-medium px-1.5 py-0.5 rounded-full bg-white/[0.03] border border-white/[0.06] text-white/45">
                      {plan.billingCycle}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-white tracking-tight">
                    {plan.name}
                  </h3>

                  <p className="mt-1.5 text-sm text-white/50 leading-relaxed min-h-[36px]">
                    {plan.description}
                  </p>

                  {/* Placeholder Price & Credit Allowance Display */}
                  <div className="mt-4 pt-4 border-t border-white/[0.04]">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                        {plan.pricePlaceholder}
                      </span>
                    </div>

                    <div
                      className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs text-[10px] font-medium text-fuchsia-200"
                      style={{
                        background: 'rgba(217, 70, 239, 0.08)',
                        border: '1px solid rgba(217, 70, 239, 0.16)',
                      }}
                    >
                      <Coins className="w-2.5 h-2.5 text-[#d946ef]" />
                      <span>{plan.creditAllowance}</span>
                    </div>
                  </div>

                  {/* Feature List */}
                  <ul className="mt-4 space-y-2.5" aria-label={`${plan.name} features`}>
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-[11px] text-white/60"
                      >
                        <span
                          className="mt-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            background: isPopular
                              ? 'rgba(217, 70, 239, 0.12)'
                              : 'rgba(168, 85, 247, 0.1)',
                            border: isPopular
                              ? '1px solid rgba(217, 70, 239, 0.2)'
                              : '1px solid rgba(168, 85, 247, 0.18)',
                          }}
                        >
                          <Check className="w-2.5 h-2.5 text-fuchsia-300" />
                        </span>
                        <span className="leading-none">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Plan CTA */}
                <div className="mt-5 pt-4 border-t border-white/[0.04]">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={onBegin}
                    className={`w-full justify-center text-sm ${
                      isPopular
                        ? 'btn-premium-start'
                        : 'btn-outline-cta flex items-center gap-1.5'
                    }`}
                  >
                    <span>{plan.cta}</span>
                    <ArrowRight className="w-3 h-3" />
                  </motion.button>
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Small placeholder notice */}
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-6 text-center text-xs sm:text-sm text-white/35 max-w-xl mx-auto"
        >
          {PRICING_CONFIG.billingDisclaimer}
        </motion.p>
      </div>
    </section>
  )
}