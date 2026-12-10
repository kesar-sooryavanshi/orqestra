export interface NavRouteItem {
  path: string;
  label: string;
  section: 'workspace' | 'system';
  description: string;
  phaseStatus: 'active' | 'planned';
}

export const NAV_ITEMS: NavRouteItem[] = [
  {
    path: '/',
    label: 'Overview',
    section: 'workspace',
    description: 'Infrastructure health, service readiness, and platform status',
    phaseStatus: 'active',
  },
  {
    path: '/playground',
    label: 'Playground',
    section: 'workspace',
    description: 'Interactive prompt testing across connected LLM providers',
    phaseStatus: 'planned',
  },
  {
    path: '/router',
    label: 'Model Router',
    section: 'workspace',
    description: 'Policy-driven AI routing, fallbacks, and latency/cost optimization',
    phaseStatus: 'planned',
  },
  {
    path: '/arena',
    label: 'Model Arena',
    section: 'workspace',
    description: 'Side-by-side model output comparison and human preference scoring',
    phaseStatus: 'planned',
  },
  {
    path: '/evaluations',
    label: 'Agent Evaluations',
    section: 'workspace',
    description: 'Automated agent evaluation suites, assertions, and regression checks',
    phaseStatus: 'planned',
  },
  {
    path: '/observability',
    label: 'Observability',
    section: 'workspace',
    description: 'Distributed LLM traces, spans, and structured execution logs',
    phaseStatus: 'planned',
  },
  {
    path: '/cost',
    label: 'Cost Analytics',
    section: 'workspace',
    description: 'Token usage attribution, spend tracking, and budget alerts',
    phaseStatus: 'planned',
  },
  {
    path: '/registry',
    label: 'Prompt Registry',
    section: 'workspace',
    description: 'Versioned prompt templates, environments, and release history',
    phaseStatus: 'planned',
  },
  {
    path: '/experiments',
    label: 'Experiments',
    section: 'workspace',
    description: 'Controlled A/B routing and prompt evaluation experiments',
    phaseStatus: 'planned',
  },
  {
    path: '/settings',
    label: 'Settings',
    section: 'system',
    description: 'Appearance, workspace configuration, and system diagnostics',
    phaseStatus: 'active',
  },
];
