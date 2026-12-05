/*
 * Centralized pricing and credit allowance configuration for Fantasy AI.
 * All prices and credit allowances are clearly marked placeholders until
 * final billing tiers and payment integration are established.
 */

export const PRICING_CONFIG = {
  currencyNotice: 'Placeholder tiers — final pricing & credit allowances coming soon',
  billingDisclaimer:
    'Credit allowances and subscription pricing are currently placeholders and will be finalized before payment integration goes live.',
  plans: [
    {
      id: 'starter',
      name: 'Starter Plan',
      tierLabel: 'STARTER',
      pricePlaceholder: 'Tier',
      billingCycle: 'Placeholder tier',
      creditAllowance: 'Starter Credits (TBD)',
      description:
        'A simple starting point for discovering your creative possibilities.',
      features: [
        'Starter credit allowance.',
        'Access to available creative workflows.',
        'Basic project exploration.',
      ],
      cta: 'Start Exploring',
      popular: false,
      accent: 'purple',
    },
    {
      id: 'creator',
      name: 'Creator Plan',
      tierLabel: 'CREATOR',
      pricePlaceholder: 'Pricing TBD',
      billingCycle: 'Placeholder tier',
      creditAllowance: 'Monthly Credits (TBD)',
      badge: 'Most Popular',
      description:
        'For creators who want to produce content consistently.',
      features: [
        'Larger monthly credit allowance.',
        'Expanded content-generation access.',
        'Multiple creative workflows.',
        'Project organization.',
      ],
      cta: 'Choose Creator',
      popular: true,
      accent: 'magenta',
    },
    {
      id: 'studio',
      name: 'Studio Plan',
      tierLabel: 'STUDIO',
      pricePlaceholder: 'Pricing TBD',
      billingCycle: 'Placeholder tier',
      creditAllowance: 'Configurable Credits (TBD)',
      description:
        'For advanced creative production and growing teams.',
      features: [
        'Higher configurable credit allowance.',
        'Advanced creative workflow access.',
        'Expanded workspace options.',
        'Team capabilities as available.',
      ],
      cta: 'Explore Studio',
      popular: false,
      accent: 'violet',
    },
  ],
}

