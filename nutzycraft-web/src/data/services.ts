import type { ProjectCardId } from './projects';

export type ServiceIconName =
  | 'Smartphone'
  | 'AppWindow'
  | 'Building2'
  | 'GitFork'
  | 'Database'
  | 'Bot'
  | 'Brain'
  | 'ScanText'
  | 'Sparkles';

export interface ServiceItem {
  id: string;
  column: 'engineering' | 'ai';
  icon: ServiceIconName;
  title: string;
  subtitle: string;
  overview: string;
  deliverables: string[];
  techStack: string[];
  timeline: string;
  matchedProjectId: ProjectCardId;
}

export const SERVICES: ServiceItem[] = [
  // Column 1 — Engineering
  {
    id: 'app-development',
    column: 'engineering',
    icon: 'Smartphone',
    title: 'App Development',
    subtitle: 'Native iOS and Android apps',
    overview:
      'Production-ready mobile apps engineered for smooth 60fps gestures, offline resilience, push notifications, and seamless Sri Lankan & global payment flows.',
    deliverables: [
      'Clickable Figma mobile prototype & design tokens',
      'iOS & Android production builds (App Store & Play Store submission)',
      'Offline-first sync, real-time GPS & push alerts',
      'Automated crash telemetry & 30-day launch warranty',
    ],
    techStack: ['React Native', 'Expo', 'Swift / Kotlin', 'Firebase', 'REST / GraphQL'],
    timeline: '6–10 weeks',
    matchedProjectId: 'route',
  },
  {
    id: 'web-development',
    column: 'engineering',
    icon: 'AppWindow',
    title: 'Web Development',
    subtitle: 'Web apps, portals and dashboards',
    overview:
      'High-craft web platforms, SaaS dashboards, customer portals, and interactive brand sites built with modern TypeScript architectures and instant responsiveness.',
    deliverables: [
      'Responsive UI/UX design system & component library',
      'Full-stack TypeScript frontend + secured API layer',
      'Role-based dashboards, auth & live notifications',
      'Vercel / Cloud CI/CD deployment & Core Web Vitals tuning',
    ],
    techStack: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL'],
    timeline: '4–8 weeks',
    matchedProjectId: 'workspace',
  },
  {
    id: 'business-systems',
    column: 'engineering',
    icon: 'Building2',
    title: 'Business Systems',
    subtitle: 'ERP, finance and operations platforms',
    overview:
      'Custom ERP, inventory, pharmacy, dispatch, and finance systems tailored around your exact workflows so teams ditch brittle spreadsheets permanently.',
    deliverables: [
      'Domain workflow audit & relational database schema',
      'Inventory, order dispatch, invoicing & ledger modules',
      'Multi-branch permissions & audit trail logging',
      'Staff onboarding guide & zero-downtime data migration',
    ],
    techStack: ['Java Spring Boot', 'Node.js', 'SQL Server', 'PostgreSQL', 'React'],
    timeline: '8–14 weeks',
    matchedProjectId: 'erp',
  },
  {
    id: 'integration-automation',
    column: 'engineering',
    icon: 'GitFork',
    title: 'Integration & Automation',
    subtitle: 'Connect your systems, automate the busywork',
    overview:
      'Bridge CRMs, accounting tools, WhatsApp Cloud API, PayHere, Stripe, and internal ERPs with resilient webhook pipelines and background worker orchestration.',
    deliverables: [
      'Bi-directional API middleware & webhook orchestration',
      'PayHere, Stripe & local bank reconciliation sync',
      'Automated WhatsApp, SMS & email notification triggers',
      'Retry queues, observability dashboards & alerting',
    ],
    techStack: ['FastAPI', 'Node.js', 'Redis Queues', 'WhatsApp Cloud API', 'Webhooks'],
    timeline: '2–5 weeks',
    matchedProjectId: 'code',
  },
  {
    id: 'data-engineering',
    column: 'engineering',
    icon: 'Database',
    title: 'Data Engineering',
    subtitle: 'Pipelines, live sync and analytics',
    overview:
      'Reliable ETL pipelines, vector search indexes, and executive analytics warehouses that turn scattered operational databases into real-time decisions.',
    deliverables: [
      'Automated ingestion pipelines & schema validation',
      'Live reporting dashboards with sub-second SQL views',
      'Vector indexing for semantic search across internal docs',
      'Scheduled backups, row-level access & cost monitoring',
    ],
    techStack: ['Python', 'PostgreSQL', 'pgvector', 'dbt', 'Docker'],
    timeline: '4–8 weeks',
    matchedProjectId: 'audio',
  },

  // Column 2 — AI
  {
    id: 'ai-agents',
    column: 'ai',
    icon: 'Bot',
    title: 'AI Agents & Assistants',
    subtitle: 'Chat, voice and knowledge assistants',
    overview:
      'Domain-grounded AI agents across web chat, WhatsApp, and voice channels with strict guardrails, human handoff, and multi-tenant knowledge bases.',
    deliverables: [
      'Multi-tenant RAG knowledge pipeline with citation checks',
      'WhatsApp, web widget & internal Slack/Teams deployment',
      'Tool calling for live bookings, order lookups & tickets',
      'Guardrails, latency telemetry & human escalation console',
    ],
    techStack: ['Next.js', 'NestJS', 'RAG', 'OpenAI / Gemini', 'WhatsApp API'],
    timeline: '3–6 weeks',
    matchedProjectId: 'portal',
  },
  {
    id: 'custom-ai-models',
    column: 'ai',
    icon: 'Brain',
    title: 'Custom AI Models',
    subtitle: 'Trained and fine-tuned on your data',
    overview:
      'Fine-tuned LLMs, security classifiers, and forecasting models evaluated against real production benchmarks and hosted on private, predictable infrastructure.',
    deliverables: [
      'Dataset curation, cleaning & evaluation benchmark suite',
      'Fine-tuned model weights or specialized firewall classifiers',
      'Containerized low-latency inference API (FastAPI + Docker)',
      'Drift monitoring & continuous feedback loop setup',
    ],
    techStack: ['Python', 'PyTorch', 'FastAPI', 'Docker', 'LLM Security'],
    timeline: '5–9 weeks',
    matchedProjectId: 'code',
  },
  {
    id: 'document-ai-vision',
    column: 'ai',
    icon: 'ScanText',
    title: 'Document AI & Vision',
    subtitle: 'Read IDs, forms and documents',
    overview:
      'High-accuracy OCR and vision extraction pipelines that read Sri Lankan NICs, VAT invoices, customs slips, and handwritten medical prescriptions cleanly into JSON.',
    deliverables: [
      'Multi-layout invoice, ID & form extraction pipeline',
      'Confidence scoring with human-in-the-loop review queue',
      'Direct ERP / accounting export in JSON, CSV & webhooks',
      'Privacy-first encryption & configurable retention rules',
    ],
    techStack: ['Python', 'Vision LLMs', 'OCR Pipeline', 'FastAPI', 'PostgreSQL'],
    timeline: '3–6 weeks',
    matchedProjectId: 'docai',
  },
  {
    id: 'ai-in-your-product',
    column: 'ai',
    icon: 'Sparkles',
    title: 'AI in Your Product',
    subtitle: 'Add AI to the apps you already have',
    overview:
      'Embed lecture summarization, smart semantic search, copilot drafting, or automated triage straight into your existing SaaS or mobile product without rewriting it.',
    deliverables: [
      'Architecture blueprint tailored to your existing stack',
      'Streaming UI components & low-latency inference endpoints',
      'Prompt versioning, token budgeting & caching layer',
      'End-to-end QA testing & engineering team handoff',
    ],
    techStack: ['TypeScript', 'Python', 'Whisper', 'Streaming APIs', 'React'],
    timeline: '2–5 weeks',
    matchedProjectId: 'audio',
  },
];

export const ENGINEERING_SERVICES = SERVICES.filter((s) => s.column === 'engineering');
export const AI_SERVICES = SERVICES.filter((s) => s.column === 'ai');
