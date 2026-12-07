"use client";

import { ArrowRight, Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { brandIcon, brandName } from "@/lib/site";

const sections = [
  { href: "#preview", label: "Preview" },
  { href: "#workflow", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
];

export function LandingHeader() {
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const narrowScreen = window.matchMedia("(max-width: 690px)");
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      toggle.current?.focus();
    }
    function closeOnResize(event: MediaQueryListEvent) {
      if (!event.matches) setOpen(false);
    }

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    narrowScreen.addEventListener("change", closeOnResize);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      narrowScreen.removeEventListener("change", closeOnResize);
    };
  }, [open]);

  return (
    <header
      className="landing-header"
      ref={header}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className="landing-container landing-nav">
        <Link href="/" className="landing-brand" onClick={() => setOpen(false)}>
          <Image src={brandIcon} width={36} height={36} alt="" priority />{brandName}
        </Link>
        <nav className="landing-desktop-nav" aria-label="Primary navigation">
          {sections.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <div className="landing-account">
          <ThemeToggle />
          <Link href="/dashboard" className="landing-button landing-secondary landing-desktop-dashboard">
            Dashboard <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <button
            ref={toggle}
            className="landing-menu-toggle"
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="landing-mobile-nav"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <nav id="landing-mobile-nav" className="landing-mobile-nav" aria-label="Primary navigation" hidden={!open}>
        {sections.map(({ href, label }) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
        <Link href="/dashboard" onClick={() => setOpen(false)}>
          Dashboard <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </nav>
    </header>
  );
}
