import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { CurrencySwitcher } from "./CurrencySwitcher";
import {
  Dumbbell,
  Globe,
  Menu,
  X,
  Shield,
  UserCheck,
  Flame,
  Home,
  CreditCard,
  Video,
} from "lucide-react";

export function Navbar() {
  const { lang, setLang, t, setIsQuizModalOpen } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";

  const navLinks = [
    { href: isHome ? "#about" : "/#about", label: t.nav.about },
    { href: isHome ? "#achievements" : "/#achievements", label: t.nav.achievements },
    { href: isHome ? "#transformations" : "/#transformations", label: t.nav.transformations },
    { href: isHome ? "#how-it-works" : "/#how-it-works", label: t.nav.howItWorks },
    { href: "/pricing", label: t.nav.pricing, isRoute: true },
    { href: "/exercises", label: t.nav.exercises, isRoute: true },
    { href: isHome ? "#faq" : "/#faq", label: t.nav.faq },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#05070B]/95 backdrop-blur-xl border-b border-brand-blue/30 shadow-card-dark">
        {/* Top Championship Identity Ribbon */}
        <div className="bg-gradient-to-r from-brand-navy via-brand-blue to-brand-navy border-b border-white/15 py-1 px-3 sm:px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-white">
            <div className="flex items-center gap-2 truncate">
              <span className="px-2 py-0.5 rounded bg-brand-black/60 border border-white/20 text-brand-grey shrink-0">
                🇪🇬 EG • CALISTHENICS
              </span>
              <span className="hidden sm:inline text-brand-grey truncate">
                {lang === "ar"
                  ? "أكاديمية الكابتن المصري للتدريب الأونلاين — القوة تُكتسب بالالتزام"
                  : "CONTROL YOUR BODY • OWN YOUR MOVEMENT"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-brand-grey shrink-0">
              <span>🥇 1st Move DB & EGYFit</span>
              <span className="hidden md:inline">•</span>
              <span className="hidden md:inline">🥈 2nd Cali Coast</span>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
            <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden border-2 border-brand-blue shadow-glow group-hover:scale-105 transition-transform bg-brand-navy flex items-center justify-center">
              <img
                src="/images/coach/image7.jpeg"
                alt="EL Masry"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute bottom-0 inset-x-0 h-1 bg-brand-blue" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-xl sm:text-3xl font-black tracking-wider text-white leading-none">
                EL MASRY
              </span>
              <span className="text-[9px] sm:text-[10px] tracking-[0.2em] text-brand-grey font-bold uppercase mt-0.5 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-blue inline-block" />
                {t.nav.brandSub}
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1 bg-white/[0.04] border border-white/10 rounded-2xl p-1.5">
            {navLinks.map((item) => {
              const active =
                (item.isRoute && location.pathname === item.href) ||
                (!item.isRoute && location.hash === item.href);
              return item.isRoute ? (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`px-3.5 py-2 rounded-xl text-xs xl:text-sm font-bold transition-all ${
                    active
                      ? "bg-brand-blue text-white shadow-glow"
                      : "text-brand-grey hover:text-white hover:bg-white/5"
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  className="px-3.5 py-2 rounded-xl text-xs xl:text-sm font-bold text-brand-grey hover:text-white hover:bg-white/5 transition-all"
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <CurrencySwitcher compact />

            <button
              type="button"
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              aria-label="Switch Language"
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-brand-grey-mid/25 bg-brand-grey/10 hover:bg-white hover:text-brand-black text-xs font-extrabold text-white transition-all"
            >
              <Globe className="w-3.5 h-3.5 text-brand-accent" />
              <span>{lang === "ar" ? "EN" : "عربي"}</span>
            </button>

            <Link
              to="/client"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-brand-grey-mid/30 bg-brand-grey text-brand-black hover:bg-white text-xs font-extrabold transition-all shadow-sm"
            >
              <UserCheck className="w-3.5 h-3.5 text-brand-blue" />
              <span>{t.nav.clientArea}</span>
            </Link>

            <Link
              to="/admin"
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-brand-blue/50 bg-brand-navy hover:bg-brand-blue text-xs font-bold text-white transition-all"
            >
              <Shield className="w-3.5 h-3.5 text-brand-accent" />
              <span>{t.nav.admin}</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsQuizModalOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 justify-center px-4 py-2 rounded-xl bg-brand-blue hover:bg-brand-accent text-white font-black text-xs sm:text-sm shadow-glow transition-all"
            >
              <Flame className="w-4 h-4" />
              <span>{t.nav.levelQuiz}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle Menu"
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl border border-brand-blue/50 bg-brand-navy text-white active:scale-95 transition-transform"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-brand-blue/30 bg-brand-black px-4 pt-3 pb-6 space-y-3 shadow-2xl max-h-[82vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((item) =>
                item.isRoute ? (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="px-3.5 py-3 rounded-xl bg-brand-navy border border-white/10 text-xs sm:text-sm font-black text-white active:bg-brand-blue flex items-center justify-between"
                  >
                    <span>{item.label}</span>
                    <span className="text-brand-accent">→</span>
                  </Link>
                ) : (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="px-3.5 py-3 rounded-xl bg-brand-navy border border-white/10 text-xs sm:text-sm font-black text-white active:bg-brand-blue flex items-center justify-between"
                  >
                    <span>{item.label}</span>
                    <span className="text-brand-accent">→</span>
                  </a>
                )
              )}
            </div>

            <div className="pt-2 grid grid-cols-2 gap-2 border-t border-white/10">
              <Link
                to="/client"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-white text-brand-black text-xs font-black shadow-md"
              >
                <UserCheck className="w-4 h-4 text-brand-blue" />
                <span>{t.nav.clientArea}</span>
              </Link>
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-1.5 py-3 rounded-xl border border-brand-blue/50 bg-brand-navy text-xs font-black text-white"
              >
                <Shield className="w-4 h-4 text-brand-accent" />
                <span>{t.nav.admin}</span>
              </Link>
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setIsQuizModalOpen(true);
              }}
              className="w-full py-3.5 rounded-xl bg-brand-blue text-white font-black text-sm shadow-glow flex items-center justify-center gap-2"
            >
              <Dumbbell className="w-4 h-4" />
              <span>{t.nav.levelQuiz}</span>
            </button>
          </div>
        )}
      </header>

      {/* =====================================================================
          COMFORTABLE MOBILE BOTTOM NAVIGATION BAR (THUMB-FRIENDLY APP UX)
         ===================================================================== */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#05070B]/95 backdrop-blur-xl border-t-2 border-brand-blue px-2 py-1.5 shadow-[0_-10px_30px_rgba(0,0,0,0.85)]"
      >
        <div className="grid grid-cols-5 items-center gap-1 max-w-md mx-auto">
          <Link
            to="/"
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-black transition-all ${
              location.pathname === "/"
                ? "text-brand-blue bg-brand-blue/15"
                : "text-brand-grey hover:text-white"
            }`}
          >
            <Home className="w-4 h-4 mb-0.5" />
            <span>{lang === "ar" ? "الرئيسية" : "Home"}</span>
          </Link>

          <Link
            to="/pricing"
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-black transition-all ${
              location.pathname === "/pricing"
                ? "text-brand-blue bg-brand-blue/15"
                : "text-brand-grey hover:text-white"
            }`}
          >
            <CreditCard className="w-4 h-4 mb-0.5" />
            <span>{lang === "ar" ? "الباقات" : "Plans"}</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsQuizModalOpen(true)}
            className="flex flex-col items-center justify-center -mt-4 py-2 px-2 rounded-2xl bg-brand-blue text-white text-[10px] font-black shadow-glow border-2 border-white/25 active:scale-95 transition-transform"
          >
            <Flame className="w-4 h-4 mb-0.5" />
            <span>{lang === "ar" ? "اختبر مستواك" : "Start Quiz"}</span>
          </button>

          <Link
            to="/exercises"
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-black transition-all ${
              location.pathname === "/exercises"
                ? "text-brand-blue bg-brand-blue/15"
                : "text-brand-grey hover:text-white"
            }`}
          >
            <Video className="w-4 h-4 mb-0.5" />
            <span>{lang === "ar" ? "التمارين" : "Library"}</span>
          </Link>

          <Link
            to="/client"
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-black transition-all ${
              location.pathname === "/client"
                ? "text-brand-blue bg-brand-blue/15"
                : "text-brand-grey hover:text-white"
            }`}
          >
            <UserCheck className="w-4 h-4 mb-0.5" />
            <span>{lang === "ar" ? "حسابي" : "Portal"}</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
