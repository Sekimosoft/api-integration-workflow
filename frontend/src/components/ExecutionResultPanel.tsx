"use client";

import { useState } from "react";
import { getMessages, labelStatus, labelStep, translateResponseError, translateStepDetail } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { colors, statusColor, wrapText, buttonSecondary } from "@/lib/theme";
import type { LeadHandoffResponse, WorkflowStep } from "@/types";

type Props = {
  response: LeadHandoffResponse;
};

export function ExecutionResultPanel({ response }: Props) {
  const { locale } = useLocale();
  const t = getMessages(locale);
  const [copyStatus, setCopyStatus] = useState("");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(response, null, 2));
      setCopyStatus(t.copied);
      setTimeout(() => setCopyStatus(""), 2000);
    } catch {
      setCopyStatus(t.copyFailed);
    }
  }

  return (
    <div style={{ display: "grid", gap: "1.25rem", minWidth: 0 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "1.125rem" }}>{t.executionResult}</h2>
        <span
          style={{
            padding: "0.25rem 0.75rem",
            borderRadius: 999,
            fontSize: "0.8125rem",
            fontWeight: 700,
            background: `${statusColor(response.status)}22`,
            color: statusColor(response.status),
            border: `1px solid ${statusColor(response.status)}55`,
          }}
        >
          {labelStatus(locale, response.status)}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
          gap: "0.75rem",
        }}
      >
        <Meta label={t.executionId} value={response.executionId} />
        <Meta label={t.correlationId} value={response.correlationId} />
        {response.crmContactId && <Meta label={t.crmContactId} value={response.crmContactId} />}
        {response.notificationId && <Meta label={t.notificationId} value={response.notificationId} />}
      </div>

      {response.duplicate && (
        <p style={{ margin: 0, color: colors.warning, fontSize: "0.875rem" }}>{t.duplicate}</p>
      )}

      {response.error && (
        <p style={{ margin: 0, color: colors.danger, fontSize: "0.875rem", ...wrapText }}>
          {translateResponseError(locale, response.error)}
        </p>
      )}

      <div>
        <h3 style={{ margin: "0 0 0.75rem", fontSize: "1rem" }}>{t.stepTimeline}</h3>
        <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: "0.625rem" }}>
          {response.steps.map((step, index) => (
            <StepRow key={`${step.name}-${index}`} step={step} index={index + 1} />
          ))}
        </ol>
      </div>

      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            marginBottom: "0.5rem",
            flexWrap: "wrap",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "1rem" }}>{t.auditLog}</h3>
          <button type="button" style={buttonSecondary} onClick={handleCopy}>
            {t.copyAuditLog}
          </button>
        </div>
        {copyStatus && (
          <p style={{ color: colors.success, margin: "0 0 0.5rem", fontSize: "0.8125rem" }}>
            {copyStatus}
          </p>
        )}
        <pre
          style={{
            margin: 0,
            padding: "1rem",
            borderRadius: 8,
            background: "#0d1117",
            border: `1px solid ${colors.border}`,
            overflow: "auto",
            maxHeight: 320,
            fontSize: "0.8125rem",
            ...wrapText,
          }}
        >
          {JSON.stringify(response, null, 2)}
        </pre>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ minWidth: 0 }}>
      <p style={{ margin: "0 0 0.25rem", color: colors.muted, fontSize: "0.75rem" }}>{label}</p>
      <p style={{ margin: 0, fontSize: "0.875rem", ...wrapText }}>{value}</p>
    </div>
  );
}

function StepRow({ step, index }: { step: WorkflowStep; index: number }) {
  const { locale } = useLocale();
  const stepColor = step.status === "success" ? colors.success : colors.danger;

  return (
    <li
      style={{
        display: "grid",
        gridTemplateColumns: "auto minmax(0, 1fr) auto",
        gap: "0.75rem",
        alignItems: "start",
        padding: "0.75rem",
        borderRadius: 8,
        background: colors.surfaceAlt,
        border: `1px solid ${colors.border}`,
      }}
    >
      <span
        style={{
          width: 28,
          height: 28,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: `${stepColor}22`,
          color: stepColor,
          fontWeight: 700,
          fontSize: "0.8125rem",
          flexShrink: 0,
        }}
      >
        {index}
      </span>
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: "0 0 0.25rem", fontWeight: 600, fontSize: "0.875rem" }}>
          {labelStep(locale, step.name)}
        </p>
        <p style={{ margin: 0, color: colors.muted, fontSize: "0.8125rem", ...wrapText }}>
          {translateStepDetail(locale, step.detail)}
        </p>
      </div>
      <span style={{ color: colors.muted, fontSize: "0.75rem", whiteSpace: "nowrap" }}>
        {step.durationMs}ms
        {step.attemptCount > 1 ? ` · ×${step.attemptCount}` : ""}
      </span>
    </li>
  );
}
