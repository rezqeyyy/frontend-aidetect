import type { ReactNode } from "react";

export function PageIntro({ title, lede, children }: { title: string; lede: string; children?: ReactNode }) {
  return (
    <div className="page-intro">
      <h1 className="page-intro__title">{title}</h1>
      <p className="page-intro__lede">{lede}</p>
      {children}
    </div>
  );
}
