"use client";

import { PilotInvite } from "@/components/PilotInvite";
import {useCopy} from "@/lib/workspace-ja";
import { useState } from "react";
import { ExecutionResultPanel } from "@/components/ExecutionResultPanel";
import { LanguageToggle } from "@/components/LanguageToggle";
import { LeadHandoffForm } from "@/components/LeadHandoffForm";
import { useLocale } from "@/lib/locale-context";
import { getMessages } from "@/lib/i18n";
import type { LeadHandoffResponse } from "@/types";
import { colors, layout } from "@/lib/theme";

export function HomePage() {
  const tr=useCopy();
  const { locale } = useLocale();
  const t = getMessages(locale);
  const [response, setResponse] = useState<LeadHandoffResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <main style={layout.page}>
      <div style={layout.container}>
        <header style={{ marginBottom: "2rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "1rem",
              flexWrap: "wrap",
              marginBottom: "0.5rem",
            }}
          >
            <p
              style={{
                color: colors.accent,
                fontWeight: 600,
                margin: 0,
                fontSize: "0.875rem",
              }}
            >
              {t.brand}
            </p>
            <LanguageToggle />
          </div>
          <h1 style={{ margin: "0 0 0.75rem", fontSize: "clamp(1.75rem, 4vw, 2.25rem)" }}>
            {t.title}
          </h1>
          <p style={{ color: colors.muted, margin: 0, maxWidth: 640, lineHeight: 1.6 }}>
            {t.description}
          </p>
        </header>
        {(
          <aside className="demoGuide" aria-label={tr("Sample instructions")}>
            <strong>{tr("Mock CRM and notifications · No external delivery.")}</strong>
            <p>{tr("Try it in 3 steps · No sign-up required")}</p>
            <ol><li>{tr("Load a fresh sample.")}</li><li>{tr("Execute the workflow and inspect each step.")}</li><li>{tr("Execute again to see a duplicate. Load a new sample for a new run.")}</li></ol>
            <div role="status">{tr(loading ? "Working… The sample service may take a minute to start." : error ? "If the service is starting, wait a moment and retry." : "Use fictional data only.")}</div>
          </aside>
        )}

        <div style={{ display: "grid", gap: "1.5rem", minWidth: 0, maxWidth: "100%" }}>
          <section style={layout.card}>
            <h2 style={{ margin: "0 0 1rem", fontSize: "1.125rem" }}>{t.sectionInput}</h2>
            <fieldset disabled={loading} style={{ margin: 0, padding: 0, border: 0, minWidth: 0 }}>
            <LeadHandoffForm
              onResult={setResponse}
              onError={setError}
              onLoading={(busy) => { if (busy) setResponse(null); setLoading(busy); }}
            />
            </fieldset>
            {loading && (
              <p style={{ color: colors.muted, marginTop: "1rem", marginBottom: 0 }}>
                {t.executing}
              </p>
            )}
            {error && (
              <p style={{ color: colors.danger, marginTop: "1rem", marginBottom: 0 }}>{tr(error)}</p>
            )}
          </section>

          {response && (
            <section style={layout.card}>
              <ExecutionResultPanel response={response} />
            </section>
          )}
        </div>

        {(
          <nav className="demoLinks" aria-label={tr("Project resources")}>
            <span>{tr("Technology Stack · Next.js, TypeScript, Python, FastAPI")}</span>
            <a href="https://github.com/Sekimosoft/api-integration-workflow">GitHub</a>
            <a href={locale==="ja"?"https://sekimosoft.com/ja":"https://sekimosoft.com/"}>{tr("Back to Sekimosoft")}</a>
            <a href={locale==="ja"?"https://sekimosoft.com/ja/contact/project":"https://sekimosoft.com/contact/project"}>{tr("Discuss Your Project")}</a>
          </nav>
        )}
        <PilotInvite />
        <footer style={{ marginTop: "2.5rem", color: colors.muted, fontSize: "0.875rem" }}>
          {t.footer}
        </footer>
      </div>
    </main>
  );
}
