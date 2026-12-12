"use client";

import { PageIntro } from "../../components/page-intro";
import { useTranslation } from "../../i18n/locale-provider";

export function AboutPage() {
  const { t } = useTranslation();
  const a = t.about;

  return (
    <div className="container">
      <PageIntro title={a.title} lede={a.lede} />
      <div className="prose-grid">
        <section>
          <h2 className="section-title">{a.whyTitle}</h2>
          <p>{a.whyBody}</p>
        </section>

        <section>
          <h2 className="section-title">{a.scopeTitle}</h2>
          <ul className="plain-list">
            {a.scope.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="section-title">{a.dataTitle}</h2>
          <dl className="datasets">
            {a.data.map((d) => (
              <div key={d.name}>
                <dt>
                  <a href={d.href} target="_blank" rel="noreferrer">
                    {d.name}
                  </a>
                </dt>
                <dd>{d.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h2 className="section-title">{a.extensionTitle}</h2>
          <p>{a.extensionBody}</p>
          <ol className="numbered-list">
            {a.extensionSteps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="section-title">{a.privacyTitle}</h2>
          <p>{a.privacyBody}</p>
        </section>

        <section>
          <h2 className="section-title">{a.authorTitle}</h2>
          <p>{a.author}</p>
        </section>
      </div>
    </div>
  );
}
