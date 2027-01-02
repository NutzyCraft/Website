export const MANIFESTO_LINES = [
  'Your business needs everything at once.',
  'You can only trust one team.',
  'NutzyCraft makes the build agree.',
];

export interface PainPointPill {
  id: string;
  label: string;
  detail: string;
  /** Organic target position relative to center of viewport (% offsets) */
  xOffset: number;
  yOffset: number;
  rotate: number;
}

// Clean 5-row organized paired stack matching reference frame f_16 (centered cleanly above the giant 220px mascot)
export const PAIN_POINT_PILLS: PainPointPill[] = [
  { id: 'p1', label: 'Web App', detail: 'Need a custom portal?', xOffset: -115, yOffset: -178, rotate: -0.8 },
  { id: 'p2', label: 'Mobile', detail: 'iOS & Android launch', xOffset: 112, yOffset: -178, rotate: 0.8 },
  { id: 'p3', label: 'AI Agent', detail: '24/7 WhatsApp support', xOffset: -124, yOffset: -126, rotate: 0.5 },
  { id: 'p4', label: 'Legacy ERP', detail: 'Replace spreadsheets', xOffset: 116, yOffset: -126, rotate: -0.6 },
  { id: 'p5', label: 'Deadline', detail: 'Investor demo in 3w', xOffset: -118, yOffset: -74, rotate: -0.6 },
  { id: 'p6', label: 'Payments', detail: 'PayHere & Stripe sync', xOffset: 114, yOffset: -74, rotate: 0.7 },
  { id: 'p7', label: 'Cloud', detail: 'Zero-downtime deploy', xOffset: -116, yOffset: -22, rotate: 0.4 },
  { id: 'p8', label: 'Document AI', detail: 'Auto-read PDF invoices', xOffset: 118, yOffset: -22, rotate: -0.5 },
  { id: 'p9', label: 'UI / UX', detail: 'Modernize our product', xOffset: -108, yOffset: 30, rotate: -0.5 },
  { id: 'p10', label: 'QA', detail: 'Fix production bugs', xOffset: 108, yOffset: 30, rotate: 0.6 },
];

export interface ProcessStageCard {
  id: string;
  title: string;
  description: string;
  specs: [string, string, string];
  demoType: 'quiet' | 'hold' | 'talent' | 'ship' | 'handover';
}

export const PROCESS_STAGES: ProcessStageCard[] = [
  {
    id: 'stage-1',
    title: 'Quiets the rest',
    description:
      'Your project scope becomes one crisp blueprint. Noise stays out so engineering never stalls.',
    specs: [
      'Fixed technical architecture',
      'Clickable Figma prototypes',
      'Clear milestone roadmap',
    ],
    demoType: 'quiet',
  },
  {
    id: 'stage-2',
    title: 'Holds every detail',
    description:
      'Specs, assets, and revisions live inside one client hub. Nothing slides in, nothing gets lost.',
    specs: [
      'Dedicated client portal',
      'Direct engineer updates',
      'Full GitHub repo access',
    ],
    demoType: 'hold',
  },
  {
    id: 'stage-3',
    title: 'Lets the right talent in',
    description:
      'Vetted Sri Lankan engineers and AI specialists matched directly to your stack.',
    specs: [
      'Senior technical oversight',
      'Zero unmanaged freelancers',
      'Direct timezone overlap',
    ],
    demoType: 'talent',
  },
  {
    id: 'stage-4',
    title: 'Knows when to ship deep',
    description:
      'Weekly staging demos let you click, test, and refine live builds without breaking sprint focus.',
    specs: [
      'Weekly live staging links',
      'Automated CI/CD deploys',
      'Transparent sprint velocity',
    ],
    demoType: 'ship',
  },
  {
    id: 'stage-5',
    title: 'Gives it all back',
    description:
      'Production launch, documentation, and full IP ownership handed over cleanly on launch day.',
    specs: [
      '100% source code transfer',
      'Cloud & domain launch',
      '30-day stability warranty',
    ],
    demoType: 'handover',
  },
];

export const DELIVERY_ARC_COPY =
  'From first architecture sketch to live cloud launch, every milestone ships on time.';

export interface ResponsibilityItem {
  id: string;
  column: 'you' | 'nutzycraft' | 'auto';
  title: string;
  subtitle: string;
}

export const RESPONSIBILITY_COLUMNS: {
  key: 'you' | 'nutzycraft' | 'auto';
  heading: string;
}[] = [
  { key: 'you', heading: 'Needs you' },
  { key: 'nutzycraft', heading: 'NutzyCraft builds' },
  { key: 'auto', heading: 'Handled automatically' },
];

export const RESPONSIBILITY_ITEMS: ResponsibilityItem[] = [
  { id: 'r1', column: 'you', title: 'Vision', subtitle: 'Share goals & priorities' },
  { id: 'r2', column: 'you', title: 'Sign-off', subtitle: 'Approve weekly staging demos' },

  { id: 'r3', column: 'nutzycraft', title: 'UI / UX', subtitle: 'Figma systems & prototypes' },
  { id: 'r4', column: 'nutzycraft', title: 'Web & Mobile', subtitle: 'React, Next.js & React Native' },
  { id: 'r5', column: 'nutzycraft', title: 'Backend', subtitle: 'Spring Boot, Node & PostgreSQL' },
  { id: 'r6', column: 'nutzycraft', title: 'AI Systems', subtitle: 'Agents, RAG & custom models' },
  { id: 'r7', column: 'nutzycraft', title: 'Integrations', subtitle: 'PayHere, Stripe & webhooks' },

  { id: 'r8', column: 'auto', title: 'QA Testing', subtitle: 'Edge cases & load checks' },
  { id: 'r9', column: 'auto', title: 'DevOps', subtitle: 'Zero-downtime cloud launch' },
  { id: 'r10', column: 'auto', title: 'Security', subtitle: 'Auth, SSL & automated backups' },
  { id: 'r11', column: 'auto', title: 'Handover', subtitle: 'Full source code & docs' },
];
