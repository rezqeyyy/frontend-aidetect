"use client";

import { useTranslation } from "../i18n/locale-provider";

export function SiteFooter() {
  const { t } = useTranslation();
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <p>{t.footer.note}</p>
        <p>{t.about.author}</p>
      </div>
    </footer>
  );
}
