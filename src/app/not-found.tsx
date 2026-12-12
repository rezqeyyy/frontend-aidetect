"use client";

import Link from "next/link";

import { useTranslation } from "@/presentation/i18n/locale-provider";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="container page-intro">
      <h1 className="page-intro__title">{t.notFound.title}</h1>
      <p className="page-intro__lede">{t.notFound.body}</p>
      <Link href="/" className="button button--primary">
        {t.notFound.back}
      </Link>
    </div>
  );
}
