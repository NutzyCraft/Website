import { useCallback, useEffect, useState } from 'react';
import type { ProjectCardId } from './data/projects';
import type { ServiceItem } from './data/services';
import type { PricingCurrency } from './data/pricingFaq';
import {
  SmoothScrollProvider,
  useSmoothScroll,
} from './providers/SmoothScrollProvider';
import { loadAllLeads, subscribeLeadsChanged } from './utils/leadsStore';
import { GlobalSvgFilters } from './components/fx/GlobalSvgFilters';
import { Navbar } from './components/layout/Navbar';
import {
  ProjectBriefModal,
  type BriefPrefill,
} from './components/layout/ProjectBriefModal';
import {
  ServiceDrawer,
  StudioInfoDrawer,
} from './components/layout/ServiceDrawer';
import { ServicesCatalogModal } from './components/layout/ServicesCatalogModal';
import { ContactDrawer } from './components/layout/ContactDrawer';
import { LeadsAdminDrawer } from './components/layout/LeadsAdminDrawer';
import { HeroCarousel } from './components/sections/HeroCarousel';
import { ScrollWordReveal } from './components/sections/ScrollWordReveal';
import { PainPointSwarm } from './components/sections/PainPointSwarm';
import { CompletedProjectsGrid } from './components/sections/CompletedProjectsGrid';
import { ProjectEstimator } from './components/sections/ProjectEstimator';
import { ProcessStack } from './components/sections/ProcessStack';
import { DeliveryArcDark } from './components/sections/DeliveryArcDark';
import { ResponsibilityBoard } from './components/sections/ResponsibilityBoard';
import { IndiaExpansionSection } from './components/sections/IndiaExpansionSection';
import { PricingSection } from './components/sections/PricingSection';
import { FaqSection } from './components/sections/FaqSection';
import { WordAssemblyFinale } from './components/sections/WordAssemblyFinale';
import { PhysicsFooter } from './components/sections/PhysicsFooter';

function AppShell() {
  const { scrollTo } = useSmoothScroll();

  const [isDarkNav, setIsDarkNav] = useState(false);
  const [pricingCurrency, setPricingCurrency] = useState<PricingCurrency>('LKR');
  const [servicesCatalogOpen, setServicesCatalogOpen] = useState(false);
  const [activeService, setActiveService] = useState<ServiceItem | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [leadsOpen, setLeadsOpen] = useState(false);
  const [leadCount, setLeadCount] = useState(0);
  const [briefOpen, setBriefOpen] = useState(false);
  const [briefPrefill, setBriefPrefill] = useState<BriefPrefill | null>(null);
  const [studioInfoMode, setStudioInfoMode] = useState<'careers' | 'privacy' | null>(
    null,
  );
  const [externalProjectId, setExternalProjectId] =
    useState<ProjectCardId | null>(null);

  useEffect(() => {
    const syncCount = async () => {
      const res = await loadAllLeads();
      setLeadCount(res.leads.length);
    };
    void syncCount();
    const unsub = subscribeLeadsChanged(() => {
      void syncCount();
    });

    // Direct shortcut: open Leads & Excel panel via #leads or ?leads=1
    if (
      window.location.hash === '#leads' ||
      new URLSearchParams(window.location.search).get('leads') === '1'
    ) {
      setLeadsOpen(true);
    }

    return unsub;
  }, []);

  const openBrief = useCallback((prefill?: BriefPrefill) => {
    setServicesCatalogOpen(false);
    setActiveService(null);
    setContactOpen(false);
    setLeadsOpen(false);
    setStudioInfoMode(null);
    setBriefPrefill(prefill ?? null);
    setBriefOpen(true);
  }, []);

  const openLeads = useCallback(() => {
    setServicesCatalogOpen(false);
    setActiveService(null);
    setContactOpen(false);
    setStudioInfoMode(null);
    setBriefOpen(false);
    setLeadsOpen(true);
  }, []);

  const openServicesCatalog = useCallback(() => {
    setActiveService(null);
    setContactOpen(false);
    setStudioInfoMode(null);
    setBriefOpen(false);
    setServicesCatalogOpen(true);
  }, []);

  const openContact = useCallback(() => {
    setServicesCatalogOpen(false);
    setActiveService(null);
    setStudioInfoMode(null);
    setBriefOpen(false);
    setContactOpen(true);
  }, []);

  const clearExternalProject = useCallback(() => {
    setExternalProjectId(null);
  }, []);

  const handleViewProjectsFromServices = useCallback(() => {
    setServicesCatalogOpen(false);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        scrollTo('#projects', { offset: 0, duration: 1.15, force: true });
      });
    });
  }, [scrollTo]);

  const handleViewInrPricing = useCallback(() => {
    setPricingCurrency('INR');
    scrollTo('#pricing', { offset: 0, duration: 1.05, force: true });
  }, [scrollTo]);

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      <Navbar
        isDark={isDarkNav}
        onOpenServices={openServicesCatalog}
        onOpenContact={openContact}
        onOpenBrief={openBrief}
      />

      <main>
        {/* Section 1: Hero Spotlight Carousel */}
        <HeroCarousel onOpenBrief={openBrief} />

        {/* Section 2: Inline Mascot Scroll-Synced Word Reveal */}
        <ScrollWordReveal />

        {/* Section 3: Split-Text Wedge & Pain-Point Swarm */}
        <PainPointSwarm />

        {/* Section 4: Interactive 2x3 Completed IT Projects Grid */}
        <CompletedProjectsGrid
          externalSelectedId={externalProjectId}
          onClearExternalSelection={clearExternalProject}
          onBuildSimilar={(projectTitle, category) =>
            openBrief({
              referenceProject: projectTitle,
              service: category,
            })
          }
        />

        {/* Section 5: Interactive Dual-Slider Project Estimator */}
        <ProjectEstimator
          onUseEstimate={(estimate) => openBrief({ estimate })}
        />

        {/* Section 6: Sticky 5-Card Stacking Process Deck */}
        <ProcessStack />

        {/* Section 7: Dark-Mode Delivery Arc */}
        <DeliveryArcDark onDarkPolarityChange={setIsDarkNav} />

        {/* Section 8: 3-Column Animated Sorting Board */}
        <ResponsibilityBoard />

        {/* Bhopal, India Expansion Announcement — Colombo ↔ Bhopal Studio Bridge */}
        <IndiaExpansionSection
          onStartBhopalProject={() =>
            openBrief({
              service: 'Website',
              estimate: 'Bhopal, Madhya Pradesh — India Inquiry (INR / UPI / Razorpay)',
              budgetTag: 'Rs. 10k–35k (Website)',
            })
          }
          onViewInrPricing={handleViewInrPricing}
        />

        {/* Section 9: Pricing with Drop-In Mascot Toggle (LKR + INR + USD + AI Add-Ons) */}
        <PricingSection
          currency={pricingCurrency}
          onCurrencyChange={setPricingCurrency}
          onSelectTier={({ tierName, billingMode, currency, priceLabel, service, budgetTag }) =>
            openBrief({
              service,
              budgetTag,
              estimate: `${tierName} — ${priceLabel} (${currency} · ${
                billingMode === 'fixed' ? 'Fixed Project' : 'Monthly Care / Squad'
              })`,
            })
          }
        />

        {/* Section 10: Sticky Split FAQ Accordion with Hopping Mascot */}
        <FaqSection onOpenContact={openContact} />

        {/* Section 11: Mascot-Pushed Word Assembly Finale */}
        <WordAssemblyFinale onStartProject={() => openBrief()} />
      </main>

      {/* Section 12: Matter.js Playable Physics Footer & Real Contact Bar */}
      <PhysicsFooter
        onOpenBrief={() => openBrief()}
        onOpenCareers={() => setStudioInfoMode('careers')}
        onOpenPrivacy={() => setStudioInfoMode('privacy')}
        onOpenServices={openServicesCatalog}
        onOpenContact={openContact}
        onOpenLeads={openLeads}
        leadCount={leadCount}
      />

      {/* Dedicated 2-Column Engineering & AI Services Showcase */}
      <ServicesCatalogModal
        open={servicesCatalogOpen}
        onClose={() => setServicesCatalogOpen(false)}
        onSelectService={(svc) => {
          setServicesCatalogOpen(false);
          setActiveService(svc);
        }}
        onViewProjects={handleViewProjectsFromServices}
        onTalkToEngineers={() => openBrief()}
      />

      {/* Slide-over Service Detail Drawer */}
      <ServiceDrawer
        service={activeService}
        onSelectService={(svc) => setActiveService(svc)}
        onBackToCatalog={() => {
          setActiveService(null);
          setServicesCatalogOpen(true);
        }}
        onClose={() => setActiveService(null)}
        onStartServiceProject={(svc) =>
          openBrief({
            service: svc.title,
            estimate: `Typical timeline: ${svc.timeline}`,
          })
        }
      />

      {/* Dedicated Contact & Socials Slide-Over Drawer */}
      <ContactDrawer
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        onStartBrief={() => openBrief()}
      />

      {/* Careers & Privacy Slide-over Drawer */}
      <StudioInfoDrawer
        mode={studioInfoMode}
        onClose={() => setStudioInfoMode(null)}
        onApply={(role) =>
          openBrief({
            service: 'Careers Inquiry',
            referenceProject: `Role application: ${role}`,
          })
        }
      />

      {/* Interactive Project Brief Modal */}
      <ProjectBriefModal
        open={briefOpen}
        prefill={briefPrefill}
        onClose={() => setBriefOpen(false)}
        onOpenLeadsViewer={openLeads}
      />

      {/* Saved Leads Viewer, Excel (.csv) Export & Google Sheets Sync */}
      <LeadsAdminDrawer
        open={leadsOpen}
        onClose={() => setLeadsOpen(false)}
        onOpenTestBrief={() => openBrief()}
      />
    </div>
  );
}

export function App() {
  return (
    <SmoothScrollProvider>
      <GlobalSvgFilters />
      <AppShell />
    </SmoothScrollProvider>
  );
}

export default App;
