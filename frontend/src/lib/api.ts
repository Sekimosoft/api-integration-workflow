import type { LeadHandoffRequest, LeadHandoffResponse, SamplePayloadResponse } from "@/types";
import type { Locale, Messages } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

function isNetworkFailure(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err instanceof TypeError ||
    /failed to fetch|networkerror|load failed/i.test(err.message)
  );
}

export function formatApiError(err: unknown, locale: Locale, t?: Messages): string {
  const messages = t ?? getMessages(locale);
  if (err instanceof ApiError) return err.message;
  if (isNetworkFailure(err)) return messages.errApiConnection;
  if (err instanceof Error) return err.message || messages.errUnexpected;
  return messages.errUnexpected;
}

export async function fetchSamplePayload(locale: Locale = "en"): Promise<SamplePayloadResponse> {
  try {
    const response = await fetch(`${API_BASE}/api/v1/sample-payload`);
    if (!response.ok) {
      throw new ApiError(getMessages(locale).errUnexpected, response.status);
    }
    return response.json();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(formatApiError(err, locale));
  }
}

export async function executeLeadHandoff(
  payload: LeadHandoffRequest,
  locale: Locale = "en"
): Promise<LeadHandoffResponse> {
  const t = getMessages(locale);
  try {
    const response = await fetch(`${API_BASE}/api/v1/workflows/lead-handoff`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, locale }),
    });

    if (!response.ok) {
      let detail = t.errUnexpected;
      try {
        const data = await response.json();
        if (typeof data.detail === "string") detail = data.detail;
      } catch {
        detail = await response.text().catch(() => detail);
      }
      throw new ApiError(detail, response.status);
    }

    return response.json();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(formatApiError(err, locale, t));
  }
}

export function getApiBaseUrl(): string {
  return API_BASE;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
