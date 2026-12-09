
"use client";

import {
  SignInButton,
  UserButton,
  SignedOut,
  SignedIn,
} from "@clerk/nextjs";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BrainCircuit,
  Menu,
  X,
  Sparkles,
  ArrowRight,
  LayoutDashboard,
  Compass,
  HelpCircle,
  Info,
  FileText,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ThemeToggle } from "@/components/ThemeToggle";

function Header() {
  const path = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prev) => {
      const next = !prev;

      if (next) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "unset";
      }

      return next;
    });
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
    document.body.style.overflow = "unset";
  };

  const navItems = [
    { href: "/", label: "Home", icon: Compass },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    {
      href: "/dashboard/resume-analyzer",
      label: "Resume Analyzer",
      icon: FileText,
    },
    { href: "/how-it-works", label: "How It Works", icon: HelpCircle },
    { href: "/about-us", label: "About Us", icon: Info },
  ];

  return (
    <>
      {/* HEADER */}
      <header
        className={`
          fixed top-0 left-0 right-0 w-full z-50
          transition-all duration-300 ease-out
          ${scrolled
            ? "py-2.5 bg-white/90 dark:bg-[#070B14]/90 backdrop-blur-2xl border-b border-slate-200/80 dark:border-white/[0.08] shadow-lg shadow-slate-950/[0.04] dark:shadow-black/20"
            : "py-4 bg-white/60 dark:bg-[#070B14]/50 backdrop-blur-xl border-b border-slate-200/50 dark:border-white/[0.05]"
          }
        `}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* BRAND LOGO */}
          <Link
            href="/"
            className="flex items-center gap-3 group cursor-pointer shrink-0"
            aria-label="Mock AI Home"
            onClick={closeMobileMenu}
          >
            <div className="relative">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-400 via-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-105 group-hover:-rotate-3 transition-all duration-300">
                <BrainCircuit className="text-white w-6 h-6" />
              </div>

              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-400 border-2 border-white dark:border-[#070B14]" />
              </span>
            </div>

            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-slate-950 dark:text-white group-hover:opacity-85 transition-opacity">
                MockAI
                <span className="bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-500 bg-clip-text text-transparent font-mono text-sm ml-0.5">
                  .live
                </span>
              </span>

              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold tracking-[0.16em] uppercase -mt-0.5 hidden sm:block">
                AI Interview Studio
              </span>
            </div>
          </Link>

          {/* DESKTOP NAVIGATION */}
          <nav
            className="hidden md:flex items-center gap-1 p-1.5 rounded-full bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/[0.08] backdrop-blur-md shadow-sm"
            aria-label="Main Navigation"
          >
            {navItems.map((item) => {
              const isActive = path === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`
                    relative px-3 py-2.5 rounded-full text-[13px] font-medium
                    transition-all duration-300 flex items-center gap-2
                    ${isActive
                      ? "text-indigo-700 dark:text-cyan-300"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-white/70 dark:hover:bg-white/[0.06]"
                    }
                  `}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeNavIndicator"
                      className="absolute inset-0 bg-gradient-to-r from-cyan-500/[0.12] via-indigo-500/[0.12] to-purple-500/[0.12] dark:from-cyan-500/[0.16] dark:via-indigo-500/[0.16] dark:to-purple-500/[0.16] border border-indigo-500/20 dark:border-cyan-400/20 rounded-full"
                      transition={{
                        type: "spring",
                        stiffness: 350,
                        damping: 30,
                      }}
                    />
                  )}

                  <Icon
                    className={`relative z-10 w-4 h-4 ${isActive
                      ? "text-indigo-600 dark:text-cyan-400"
                      : "text-slate-500 dark:text-slate-400"
                      }`}
                  />

                  <span className="relative z-10 whitespace-nowrap">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* DESKTOP ACTIONS / AUTH / THEME TOGGLE */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <ThemeToggle />

            <SignedOut>
              <SignInButton mode="modal">
                <button className="relative group overflow-hidden rounded-xl p-[1px] font-semibold text-sm transition-all duration-300 hover:-translate-y-0.5 active:scale-95 shadow-md hover:shadow-xl hover:shadow-indigo-500/20">
                  <span className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-indigo-500 to-purple-600 rounded-xl opacity-90 group-hover:opacity-100 transition-opacity" />

                  <span className="relative flex items-center gap-2 px-4 py-2.5 rounded-[11px] bg-white dark:bg-[#0B1120] text-slate-900 dark:text-white transition-colors group-hover:bg-slate-50 dark:group-hover:bg-[#10182b]">
                    <Sparkles className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4 text-indigo-500 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              </SignInButton>
            </SignedOut>

            <SignedIn>
              <div className="flex items-center gap-3 pl-1">


                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      userButtonAvatarBox:
                        "w-10 h-10 rounded-xl ring-2 ring-indigo-500/20 ring-offset-2 ring-offset-white dark:ring-offset-[#070B14] transition-all hover:ring-cyan-400/50 hover:scale-105",
                    },
                  }}
                />
              </div>
            </SignedIn>
          </div>

          {/* MOBILE MENU TOGGLE + THEME TOGGLE */}
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />

            <SignedIn>
              <UserButton
                afterSignOutUrl="/"
                appearance={{
                  elements: {
                    userButtonAvatarBox:
                      "w-9 h-9 rounded-xl ring-1 ring-indigo-500/20 dark:ring-white/20",
                  },
                }}
              />
            </SignedIn>

            <button
              onClick={toggleMobileMenu}
              className="relative z-50 p-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-indigo-400/50 hover:text-indigo-500 dark:hover:text-cyan-400 transition-all duration-300 active:scale-95"
              aria-label={isMobileMenuOpen ? "Close Menu" : "Open Menu"}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? (
                <X size={20} />
              ) : (
                <Menu size={20} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed inset-0 top-0 bg-white/95 dark:bg-[#070B14]/95 backdrop-blur-2xl z-40 md:hidden flex flex-col pt-24 px-5 pb-8"
          >
            {/* MOBILE BRAND BANNER */}
            <div className="mb-6 p-4 rounded-2xl border border-indigo-500/15 bg-gradient-to-br from-cyan-500/[0.07] via-indigo-500/[0.07] to-purple-500/[0.07]">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-400 via-indigo-500 to-purple-600 flex items-center justify-center">
                  <BrainCircuit className="w-4 h-4 text-white" />
                </div>

                <div className="font-bold text-slate-900 dark:text-white">
                  MockAI
                  <span className="text-cyan-500">.live</span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Your personal AI interview studio. Practice smarter and prepare
                for your next opportunity.
              </p>
            </div>

            {/* NAVIGATION LINKS */}
            <div className="flex flex-col gap-2 flex-grow">
              {navItems.map((item) => {
                const isActive = path === item.href;
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMobileMenu}
                    className={`
                      flex items-center justify-between gap-3 px-4 py-3.5
                      rounded-2xl text-sm font-semibold transition-all duration-300
                      ${isActive
                        ? "bg-gradient-to-r from-cyan-500/[0.12] to-purple-500/[0.12] dark:from-cyan-500/[0.16] dark:to-purple-500/[0.16] text-indigo-700 dark:text-cyan-300 border border-indigo-500/20 dark:border-cyan-400/20 shadow-sm"
                        : "text-slate-700 dark:text-slate-300 border border-transparent hover:bg-slate-100 dark:hover:bg-white/[0.05] hover:border-slate-200 dark:hover:border-white/[0.06]"
                      }
                    `}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={`flex items-center justify-center w-9 h-9 rounded-xl ${isActive
                          ? "bg-indigo-500/10 dark:bg-cyan-400/10"
                          : "bg-slate-100 dark:bg-white/[0.05]"
                          }`}
                      >
                        <Icon
                          className={`w-5 h-5 ${isActive
                            ? "text-indigo-600 dark:text-cyan-400"
                            : "text-slate-500 dark:text-slate-400"
                            }`}
                        />
                      </span>

                      <span>{item.label}</span>
                    </span>

                    <ArrowRight
                      className={`w-4 h-4 transition-transform ${isActive
                        ? "text-indigo-500 dark:text-cyan-400"
                        : "text-slate-400 group-hover:translate-x-1"
                        }`}
                    />
                  </Link>
                );
              })}
            </div>

            {/* MOBILE AUTH ACTIONS */}
            <div className="pt-5 border-t border-slate-200 dark:border-white/10 flex flex-col gap-3">
              <SignedOut>
                <SignInButton mode="modal">
                  <button
                    onClick={closeMobileMenu}
                    className="w-full py-3.5 px-4 rounded-xl font-semibold bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all active:scale-[0.98] text-center flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Sign In & Start Free</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </SignInButton>
              </SignedOut>

              <SignedIn>
                <Link
                  href="/dashboard"
                  onClick={closeMobileMenu}
                  className="w-full py-3.5 px-4 rounded-xl font-semibold bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all active:scale-[0.98] text-center flex items-center justify-center gap-2"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Go to Practice Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </SignedIn>

              <p className="text-center text-[11px] text-slate-500 dark:text-slate-500">
                Built for your next big opportunity.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default Header;
