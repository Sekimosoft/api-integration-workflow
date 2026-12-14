"use client";

import { useState } from "react";
import { executeLeadHandoff, fetchSamplePayload, formatApiError, isValidEmail } from "@/lib/api";
import { getMessages, getSamplePayload } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import {
  buttonPrimary,
  buttonSecondary,
  colors,
  inputStyle,
  labelStyle,
} from "@/lib/theme";
import type { LeadHandoffRequest, LeadHandoffResponse } from "@/types";

type Props = {
  onResult: (result: LeadHandoffResponse) => void;
  onError: (message: string) => void;
  onLoading: (loading: boolean) => void;
};

const emptyForm: LeadHandoffRequest = {
  idempotencyKey: "",
  fullName: "",
  email: "",
  company: "",
  qualificationScore: 70,
  notes: "",
};

export function LeadHandoffForm({ onResult, onError, onLoading }: Props) {
  const { locale } = useLocale();
  const t = getMessages(locale);
  const [form, setForm] = useState<LeadHandoffRequest>(emptyForm);
  const [validationError, setValidationError] = useState("");

  function updateField<K extends keyof LeadHandoffRequest>(key: K, value: LeadHandoffRequest[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validateLocal(): string | null {
    if (!form.idempotencyKey.trim() || !form.fullName.trim() || !form.email.trim() || !form.company.trim()) {
      return t.errEmpty;
    }
    if (!isValidEmail(form.email)) return t.errInvalidEmail;
    if (form.qualificationScore < 0 || form.qualificationScore > 100) return t.errScoreRange;
    return null;
  }

  async function handleLoadSample() {
    const id = crypto.randomUUID();
    const identity = { idempotencyKey: "demo-" + id, email: "alex+" + id + "@example.invalid" };
    onLoading(true);
    onError("");
    setValidationError("");
    try {
      const remote = await fetchSamplePayload(locale);
      setForm({ ...remote.payload, ...identity, notes: remote.payload.notes ?? "" });
    } catch {
      setForm({ ...getSamplePayload(locale), ...identity });
    } finally {
      onLoading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const localError = validateLocal();
    if (localError) {
      setValidationError(localError);
      onError("");
      return;
    }

    setValidationError("");
    onError("");
    onLoading(true);
    try {
      const result = await executeLeadHandoff(form, locale);
      onResult(result);
    } catch (err) {
      onError(formatApiError(err, locale, t));
    } finally {
      onLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "grid", gap: "1rem" }}>
      <Field label={t.idempotencyKey}>
        <input
          style={inputStyle}
          value={form.idempotencyKey}
          onChange={(e) => updateField("idempotencyKey", e.target.value)}
          autoComplete="off"
        />
      </Field>
      <Field label={t.fullName}>
        <input
          style={inputStyle}
          value={form.fullName}
          onChange={(e) => updateField("fullName", e.target.value)}
          autoComplete="off"
        />
      </Field>
      <Field label={t.email}>
        <input
          style={inputStyle}
          type="email"
          value={form.email}
          onChange={(e) => updateField("email", e.target.value)}
          autoComplete="off"
        />
      </Field>
      <Field label={t.company}>
        <input
          style={inputStyle}
          value={form.company}
          onChange={(e) => updateField("company", e.target.value)}
          autoComplete="off"
        />
      </Field>
      <Field label={t.qualificationScore}>
        <input
          style={inputStyle}
          type="number"
          min={0}
          max={100}
          value={form.qualificationScore}
          onChange={(e) => updateField("qualificationScore", Number(e.target.value))}
        />
      </Field>
      <Field label={t.notes}>
        <textarea
          style={{ ...inputStyle, minHeight: 80, resize: "vertical" }}
          value={form.notes ?? ""}
          onChange={(e) => updateField("notes", e.target.value)}
        />
      </Field>

      {validationError && (
        <p style={{ color: colors.danger, margin: 0, fontSize: "0.875rem" }}>{validationError}</p>
      )}

      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button type="button" style={buttonSecondary} onClick={handleLoadSample}>
          {t.loadSample}
        </button>
        <button type="submit" style={buttonPrimary}>
          {t.executeWorkflow}
        </button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "block" }}>
      <span style={labelStyle}>{label}</span>
      {children}
    </label>
  );
}
