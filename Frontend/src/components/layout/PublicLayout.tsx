import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Lock, Mail, Menu, Phone, X } from 'lucide-react';
import { ThemeToggle } from '../shared/ThemeToggle';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Services', to: '/services' },
  { label: 'Portfolio', to: '/portfolio' },
  { label: 'How it Works', to: '/how-it-works' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
];

export function PublicLayout({
  children,
  hideHeader = false,
}: {
  children: React.ReactNode;
  hideHeader?: boolean;
}) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      {hideHeader && <ThemeToggle className="fixed right-4 top-4 z-50 shadow-md" />}
      {!hideHeader && (
        <header className="sticky top-4 z-50 mx-auto w-[95%] max-w-7xl">
        <nav className={`glass-panel ${mobileOpen ? 'rounded-3xl' : 'rounded-full'} px-7 py-5 shadow-lg`}>
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-3 font-heading text-2xl font-extrabold text-fg">
              <img src="/logo.jpg" alt="Nutzy Craft Logo" className="h-13 w-13 rounded-full object-cover shadow-xs" />
              <span>Nutzy Craft</span>
            </Link>

            <div className="hidden lg:flex items-center gap-7 text-base font-bold">
              {NAV_LINKS.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`transition hover:text-brand ${active ? 'text-brand' : 'text-fg'}`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>

            <div className="hidden lg:flex items-center gap-3">
              <ThemeToggle />
              <Link
                to="/login"
                className="rounded-full border-2 border-brand px-6 py-3 font-heading text-base font-bold text-fg transition hover:bg-brand hover:text-on-brand"
              >
                Log In
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-brand px-6 py-3 font-heading text-base font-bold text-on-brand shadow-md transition hover:-translate-y-0.5 hover:bg-brand-strong"
              >
                Join Now
              </Link>
            </div>

            <div className="flex items-center gap-2 lg:hidden">
              <ThemeToggle />
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="rounded-full p-2 text-fg hover:bg-surface/60"
                aria-label="Toggle Menu"
              >
                {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="mt-3 flex flex-col gap-3 border-t border-line/70 pt-4 pb-2 lg:hidden">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2 text-base font-bold ${
                    location.pathname === item.to ? 'text-brand' : 'text-fg'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <div className="flex gap-3 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-full border-2 border-brand py-2.5 text-center font-heading text-base font-bold text-fg"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-full bg-brand py-2.5 text-center font-heading text-base font-bold text-on-brand"
                >
                  Join Now
                </Link>
              </div>
            </div>
          )}
        </nav>
      </header>
      )}

      <main className="flex-1">{children}</main>

      <footer className="mt-16 border-t border-line/80 bg-surface/85 pt-14 pb-8 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
            <div>
              <h3 className="font-heading text-sm font-extrabold tracking-wider uppercase text-fg">ABOUT US</h3>
              <div className="my-3 h-1 w-10 rounded-full bg-brand" />
              <p className="text-sm text-fg-muted leading-relaxed">
                Nutzy Craft is a managed freelance ecosystem in Sri Lanka connecting businesses with vetted IT talent,
                designers, and creative professionals through quality assurance and secure workflows.
              </p>
              <Link to="/about" className="mt-3 inline-block text-sm font-bold text-brand hover:underline">
                Read More →
              </Link>
            </div>

            <div>
              <h3 className="font-heading text-sm font-extrabold tracking-wider uppercase text-fg">
                QUICK LINKS
              </h3>
              <div className="my-3 h-1 w-10 rounded-full bg-brand" />
              <ul className="space-y-2 text-sm text-fg-muted">
                <li>
                  <Link to="/services" className="hover:text-brand">Services</Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-brand">Pricing</Link>
                </li>
                <li>
                  <Link to="/portfolio" className="hover:text-brand">Portfolio</Link>
                </li>
                <li>
                  <Link to="/how-it-works" className="hover:text-brand">How It Works</Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-brand">Contact Us</Link>
                </li>
                <li>
                  <Link to="/legal" className="hover:text-brand">Terms &amp; Privacy</Link>
                </li>
                <li>
                  <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-fg-tertiary hover:text-brand">
                    <Lock className="h-3.5 w-3.5" /> Admin Login
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-heading text-sm font-extrabold tracking-wider uppercase text-fg">
                GET CONNECTED
              </h3>
              <div className="my-3 h-1 w-10 rounded-full bg-brand" />
              <ul className="space-y-2.5 text-sm text-fg-muted">
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-brand" />
                  <span>+94 76 689 9735</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-brand" />
                  <span>info@nutzycraft.com</span>
                </li>
                <li className="flex flex-wrap gap-3 pt-2 text-xs font-bold">
                  <a
                    href="https://www.facebook.com/share/1ZJZodYPV1/?mibextid=wwXIfr"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-surface-muted px-3 py-1.5 hover:bg-brand hover:text-on-brand"
                  >
                    Facebook
                  </a>
                  <a
                    href="https://www.instagram.com/nutzycraft?igsh=eXg3YWRmdWplMTcw&utm_source=qr"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-surface-muted px-3 py-1.5 hover:bg-brand hover:text-on-brand"
                  >
                    Instagram
                  </a>
                  <a
                    href="https://www.linkedin.com/company/nutzycraft/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-surface-muted px-3 py-1.5 hover:bg-brand hover:text-on-brand"
                  >
                    LinkedIn
                  </a>
                  <a
                    href="https://whatsapp.com/channel/0029Vb7MY8P8V0tf5Oi2zA2C"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-surface-muted px-3 py-1.5 hover:bg-brand hover:text-on-brand"
                  >
                    WhatsApp
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-line pt-6 text-center text-xs text-fg-muted">
            Copyright © 2026 All rights reserved by Nutzy Craft
          </div>
        </div>
      </footer>
    </div>
  );
}
