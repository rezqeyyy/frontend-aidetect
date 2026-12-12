"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { LOCALES, useTranslation } from "../i18n/locale-provider";

export function SiteHeader() {
  const { t, locale, setLocale } = useTranslation();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const links = [
    { href: "/", label: t.nav.detect },
    { href: "/model", label: t.nav.model },
    { href: "/evaluation", label: t.nav.evaluation },
    { href: "/about", label: t.nav.about },
  ];

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="brand" aria-label={t.meta.title}>
          <span className="brand__mark" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} />
            ))}
          </span>
          <span className="brand__name">
            Real<span className="brand__or">or</span>AI
          </span>
        </Link>

        <button
          type="button"
          className="site-header__toggle"
          aria-expanded={open}
          aria-controls="primary-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">{t.nav.menu}</span>
          <span className="burger" data-open={open} aria-hidden="true" />
        </button>

        <div id="primary-nav" className="site-header__panel" data-open={open}>
          <nav aria-label={t.nav.menu}>
            <ul className="nav">
              {links.map((l) => {
                const active = l.href === "/" ? pathname === "/" : pathname?.startsWith(l.href);
                return (
                  <li key={l.href}>
                    <Link href={l.href} className="nav__link" aria-current={active ? "page" : undefined}>
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="lang-switch" role="group" aria-label={t.nav.language}>
            {LOCALES.map((l) => (
              <button
                key={l}
                type="button"
                className="lang-switch__btn"
                aria-pressed={locale === l}
                onClick={() => setLocale(l)}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
