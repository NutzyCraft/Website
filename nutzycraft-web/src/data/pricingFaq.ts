export type PricingCurrency = 'LKR' | 'INR' | 'USD';

export interface PricingTier {
  id: 'website' | 'systems' | 'ai';
  badge: string;
  name: string;
  dark: boolean;
  prices: Record<
    PricingCurrency,
    {
      fixedPrice: string;
      fixedNote: string;
      retainerPrice: string;
      retainerNote: string;
    }
  >;
  specs: string[];
  ctaLabel: string;
  briefService: string;
  budgetTag: string;
}

export interface AiFeatureAddon {
  id: string;
  title: string;
  description: string;
  lkrPrice: string;
  inrPrice: string;
  usdPrice: string;
  briefService: string;
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'website',
    badge: 'Fast Launch',
    name: 'Starter Website',
    dark: false,
    prices: {
      LKR: {
        fixedPrice: 'Rs. 10,000+',
        fixedNote: 'one-time · business, shop & portfolio sites',
        retainerPrice: 'Rs. 7,500',
        retainerNote: 'a month · hosting, updates & WhatsApp support',
      },
      INR: {
        fixedPrice: '₹3,500+',
        fixedNote: 'one-time · Indian startup, shop & brand sites',
        retainerPrice: '₹2,500',
        retainerNote: 'a month · hosting, updates & WhatsApp care',
      },
      USD: {
        fixedPrice: '$45+',
        fixedNote: 'one-time · fast modern launch website',
        retainerPrice: '$35',
        retainerNote: 'a month · hosting, edits & priority care',
      },
    },
    specs: [
      'Mobile-first modern design for Sri Lanka, India & global brands',
      'Direct WhatsApp chat, inquiry form & Google Maps',
      'Fast loading, SEO setup & .lk / .in / .com domain launch',
      'Optional AI FAQ & lead-capture widget add-on',
    ],
    ctaLabel: 'Start a Website',
    briefService: 'Website',
    budgetTag: 'Rs. 10k–35k (Website)',
  },
  {
    id: 'systems',
    badge: 'Growth & Operations',
    name: 'Systems & Mobile Apps',
    dark: false,
    prices: {
      LKR: {
        fixedPrice: 'Rs. 65,000+',
        fixedNote: 'custom POS, ERP, booking portals & apps',
        retainerPrice: 'Rs. 45,000',
        retainerNote: 'a month · dedicated Sri Lankan engineer',
      },
      INR: {
        fixedPrice: '₹22,000+',
        fixedNote: 'custom POS, ERP, booking portals & mobile apps',
        retainerPrice: '₹15,000',
        retainerNote: 'a month · dedicated full-stack engineer (IST)',
      },
      USD: {
        fixedPrice: '$350+',
        fixedNote: 'custom web systems, dashboards & mobile apps',
        retainerPrice: '$450',
        retainerNote: 'a month · dedicated full-stack developer',
      },
    },
    specs: [
      'POS, pharmacy, tuition, booking, CRM & ERP systems',
      'PayHere, LankaQR, UPI, Razorpay & bank transfer flows',
      'English, Sinhala, Tamil & Hindi multi-language ready',
      '100% source code ownership & clear milestone billing',
    ],
    ctaLabel: 'Build a System',
    briefService: 'Business ERP',
    budgetTag: 'Rs. 35k–150k (System / App)',
  },
  {
    id: 'ai',
    badge: 'Most Popular · AI Powered',
    name: 'AI & Smart Automation',
    dark: true,
    prices: {
      LKR: {
        fixedPrice: 'Rs. 120,000+',
        fixedNote: 'custom AI agents, RAG chatbots & smart workflows',
        retainerPrice: 'Rs. 95,000',
        retainerNote: 'a month · full-stack + AI engineering squad',
      },
      INR: {
        fixedPrice: '₹42,000+',
        fixedNote: 'custom AI agents, WhatsApp bots & smart workflows',
        retainerPrice: '₹32,000',
        retainerNote: 'a month · full-stack + AI engineering squad',
      },
      USD: {
        fixedPrice: '$650+',
        fixedNote: 'end-to-end AI agents, OCR & custom platforms',
        retainerPrice: '$1,200',
        retainerNote: 'a month · dedicated full-stack & AI squad',
      },
    },
    specs: [
      '24/7 WhatsApp & Web AI agents (EN / SI / TA / HI)',
      'Document AI to auto-read invoices, IDs & bank slips',
      'Custom RAG trained on your catalog, PDFs & database',
      'Dedicated PM, QA testing, cloud launch & priority SLA',
    ],
    ctaLabel: 'Build with AI',
    briefService: 'AI Agent',
    budgetTag: 'Rs. 150k–450k (Full + AI)',
  },
];

export const AI_FEATURE_ADDONS: AiFeatureAddon[] = [
  {
    id: 'ai-web-chat',
    title: 'Website AI Sales & FAQ Chat',
    description: 'Trained on your services & prices, captures leads 24/7',
    lkrPrice: 'Rs. 15,000+',
    inrPrice: '₹5,000+',
    usdPrice: '$60+',
    briefService: 'AI Agent',
  },
  {
    id: 'ai-whatsapp-bot',
    title: 'WhatsApp AI Assistant (EN / SI / TA / HI)',
    description: 'Auto-replies orders, bookings & customer queries on WhatsApp',
    lkrPrice: 'Rs. 25,000+',
    inrPrice: '₹8,500+',
    usdPrice: '$95+',
    briefService: 'AI Agent',
  },
  {
    id: 'ai-doc-ocr',
    title: 'Invoice, ID & Bank Slip OCR AI',
    description: 'Reads bills, receipts & forms straight into your system',
    lkrPrice: 'Rs. 35,000+',
    inrPrice: '₹12,000+',
    usdPrice: '$140+',
    briefService: 'Automation',
  },
  {
    id: 'ai-custom-rag',
    title: 'Private Company Knowledge AI (RAG)',
    description: 'Instant smart search & summaries across PDFs & databases',
    lkrPrice: 'Rs. 45,000+',
    inrPrice: '₹15,000+',
    usdPrice: '$180+',
    briefService: 'Custom ML',
  },
];

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-ip',
    question: 'Do I own 100% of the source code and intellectual property?',
    answer:
      'Yes—from the first commit. You receive direct GitHub repository access throughout the build, and upon final milestone handover every line of source code, Figma design file, database schema, and cloud script transfers 100% to your company.',
  },
  {
    id: 'faq-payments',
    question: 'How do milestone payments work for Sri Lankan, Indian, and global clients?',
    answer:
      'We structure fixed projects around clear 3-to-4 stage milestones (Design, Core Build, QA & Staging, Launch). Sri Lankan businesses pay in LKR via bank transfer or PayHere, Indian clients pay in INR via UPI / Razorpay / bank transfer, and overseas clients pay in USD via Wire, Wise, or Stripe.',
  },
  {
    id: 'faq-projects',
    question: 'Can we inspect completed IT projects similar to our requirements?',
    answer:
      'Absolutely. During our 20-minute discovery call we walk you through live staging demos of completed NutzyCraft builds—including multi-tenant AI portals, ERPs, EdTech hubs, and mobile apps—so you can judge code quality and UI craft firsthand.',
  },
  {
    id: 'faq-revisions',
    question: 'How many revision rounds are included during UI/UX and development?',
    answer:
      'UI/UX prototypes include unlimited collaborative refinement until you sign off on the clickable Figma blueprint. During development, every weekly Friday staging demo includes a structured feedback loop so small refinements never derail your launch date.',
  },
  {
    id: 'faq-ai',
    question: 'Can you integrate custom AI agents or automation into our existing app?',
    answer:
      'Yes. We routinely bolt English, Sinhala, Tamil, and Hindi RAG assistants, WhatsApp Cloud AI bots, bank-slip & invoice OCR pipelines, and LLM guardrails straight onto existing React, Laravel, Spring Boot, or Node codebases via isolated FastAPI/Node microservices—no full rewrite required.',
  },
  {
    id: 'faq-postlaunch',
    question: 'What happens after launch—do you provide cloud hosting and maintenance?',
    answer:
      'Every project includes a 30-day post-launch stability warranty covering bug fixes and deployment monitoring at zero extra cost. Beyond that, we can hand off cleanly to your internal engineers or stay on via an affordable monthly care retainer starting from Rs. 7,500 / ₹2,500 a month.',
  },
];
