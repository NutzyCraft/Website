export type ProjectCardId =
  | 'portal'
  | 'workspace'
  | 'code'
  | 'erp'
  | 'audio'
  | 'route'
  | 'docai';

export interface ProjectItem {
  id: ProjectCardId;
  heroWord?: string;
  shortName: string;
  title: string;
  category: string;
  problemSolved: string;
  deliveryMetric: string;
  techStack: string[];
  toasts: {
    tag: string;
    message: string;
    tone: 'dark' | 'yellow';
  }[];
}

export const PROJECTS: Record<ProjectCardId, ProjectItem> = {
  portal: {
    id: 'portal',
    heroWord: 'portal',
    shortName: 'AI Support Portal',
    title: 'NutzyCraft Multi-Tenant AI Support Portal',
    category: 'AI Agents & Web Platform',
    problemSolved:
      'Unified client tickets, RAG-grounded AI triage, and live engineer escalation across WhatsApp and web inside one multi-tenant workspace.',
    deliveryMetric: '6 weeks · 100% IP handover',
    techStack: ['Next.js', 'NestJS', 'RAG', 'WhatsApp Cloud API'],
    toasts: [
      { tag: 'Deployment', message: 'Shipped 2 weeks early', tone: 'dark' },
      { tag: 'Client', message: 'Live across 14 enterprise tenants', tone: 'yellow' },
    ],
  },
  workspace: {
    id: 'workspace',
    heroWord: 'idea',
    shortName: 'UVSHUB EdTech',
    title: 'UVSHUB EdTech & Collaborative Tutor Portal',
    category: 'Web Application',
    problemSolved:
      'Connected 5 specialist ICT tutors and hundreds of O/L & A/L students across Sri Lanka with live classes, synced recordings, and automated exam prep.',
    deliveryMetric: '5 weeks · 100% IP handover',
    techStack: ['React', 'TypeScript', 'Tailwind', 'Google Meet API'],
    toasts: [
      { tag: 'Client', message: 'Live in production across Sri Lanka', tone: 'yellow' },
      { tag: 'Deployment', message: 'Zero downtime on exam week', tone: 'dark' },
    ],
  },
  code: {
    id: 'code',
    heroWord: 'code',
    shortName: 'SentinelGate AI',
    title: 'SentinelGate AI Firewall & Custom API Engine',
    category: 'AI Security & Custom API',
    problemSolved:
      'Intercepted prompt injections, PII leaks, and malformed LLM responses in under 12ms before payloads reach enterprise downstream systems.',
    deliveryMetric: '4 weeks · 12ms p95 latency',
    techStack: ['Python', 'FastAPI', 'Docker', 'LLM Security'],
    toasts: [
      { tag: 'Deployment', message: '99.98% uptime in production', tone: 'dark' },
      { tag: 'Security', message: 'Blocked 4,200+ unsafe prompts', tone: 'yellow' },
    ],
  },
  route: {
    id: 'route',
    heroWord: 'route',
    shortName: 'Roam Ceylon',
    title: 'Roam Ceylon & Live Transit Tracker',
    category: 'Mobile App & Travel AI',
    problemSolved:
      'Paired real-time route ETAs with a 1,500-location Sri Lanka RAG travel engine for offline-resilient island exploration on iOS and Android.',
    deliveryMetric: '7 weeks · 1,500+ curated places',
    techStack: ['React Native', 'Node.js', 'RAG (1,500 places)', 'PostgreSQL'],
    toasts: [
      { tag: 'Client', message: 'Live in production across Sri Lanka', tone: 'yellow' },
      { tag: 'Deployment', message: 'Shipped 2 weeks early', tone: 'dark' },
    ],
  },
  audio: {
    id: 'audio',
    heroWord: 'audio',
    shortName: 'PilotAI Media',
    title: 'PilotAI Lecture & Media Summarizer',
    category: 'AI in Product & Media',
    problemSolved:
      'Converted multi-hour bilingual lectures and team recordings into structured chapter notes, timestamped highlights, and flashcards automatically.',
    deliveryMetric: '5 weeks · 10x faster review',
    techStack: ['Python', 'FastAPI', 'Whisper', 'React'],
    toasts: [
      { tag: 'Deployment', message: '18,000+ minutes transcribed cleanly', tone: 'dark' },
      { tag: 'Client', message: 'Adopted by 3 university cohorts', tone: 'yellow' },
    ],
  },
  erp: {
    id: 'erp',
    heroWord: 'system',
    shortName: 'MediLink ERP',
    title: 'MediLink Pharmacy & Order ERP System',
    category: 'Enterprise Business System',
    problemSolved:
      'Replaced manual prescription logs and spreadsheet stock counts with real-time batch verification, supplier ledgers, and same-day dispatch tracking.',
    deliveryMetric: '8 weeks · 18 modules verified',
    techStack: ['Java Spring Boot', 'SQL Server', 'React', 'REST APIs'],
    toasts: [
      { tag: 'Deployment', message: 'Shipped 2 weeks early', tone: 'dark' },
      { tag: 'Client', message: 'Processing 1,400+ orders weekly', tone: 'yellow' },
    ],
  },
  docai: {
    id: 'docai',
    shortName: 'DocuSense OCR',
    title: 'DocuSense Document AI & OCR Pipeline',
    category: 'Document AI & Vision',
    problemSolved:
      'Automated extraction of VAT splits, 48-line supplier invoices, and Sri Lankan NIC forms directly into accounting ERPs with 99.2% field accuracy.',
    deliveryMetric: '4 weeks · 1,204 fields/hr',
    techStack: ['Python', 'Vision OCR', 'FastAPI', 'PostgreSQL'],
    toasts: [
      { tag: 'Client', message: 'Cut manual entry time by 84%', tone: 'yellow' },
      { tag: 'Deployment', message: 'Shipped 2 weeks early', tone: 'dark' },
    ],
  },
};

export const HERO_SLIDE_IDS: ProjectCardId[] = [
  'portal',
  'workspace',
  'code',
  'route',
  'audio',
  'erp',
];

export const GRID_PROJECT_IDS: ProjectCardId[] = [
  'route',
  'workspace',
  'audio',
  'docai',
  'erp',
  'portal',
];
