import type { LeadHandoffRequest, LeadHandoffResponse, SamplePayloadResponse } from "@/types";
import type { Locale } from "@/lib/i18n";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

export async function fetchSamplePayload(): Promise<SamplePayloadResponse> {
  const response = await fetch(`${API_BASE}/api/v1/sample-payload`);
  if (!response.ok) {
    throw new ApiError("Failed to load sample payload.", response.status);
  }
  return response.json();
}

export async function executeLeadHandoff(
  payload: LeadHandoffRequest,
  locale: Locale = "en"
): Promise<LeadHandoffResponse> {
  const response = await fetch(`${API_BASE}/api/v1/workflows/lead-handoff`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, locale }),
  });

  if (!response.ok) {
    let detail = "Workflow request failed.";
    try {
      const data = await response.json();
      if (typeof data.detail === "string") detail = data.detail;
    } catch {
      detail = await response.text().catch(() => detail);
    }
    throw new ApiError(detail, response.status);
  }

  return response.json();
}

export function getApiBaseUrl(): string {
  return API_BASE;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
