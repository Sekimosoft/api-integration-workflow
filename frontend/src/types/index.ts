export type WorkflowStatus = "success" | "retryable_failure" | "permanent_failure";

export type StepStatus = "success" | "failed" | "skipped";

export type WorkflowStep = {
  name: string;
  status: StepStatus;
  durationMs: number;
  detail: string;
  attemptCount: number;
};

export type LeadHandoffRequest = {
  idempotencyKey: string;
  fullName: string;
  email: string;
  company: string;
  qualificationScore: number;
  notes?: string;
  locale?: "en" | "ja";
  correlationId?: string;
};

export type LeadHandoffResponse = {
  executionId: string;
  correlationId: string;
  status: WorkflowStatus;
  duplicate: boolean;
  steps: WorkflowStep[];
  crmContactId?: string;
  notificationId?: string;
  error?: string;
};

export type SamplePayloadResponse = {
  payload: Omit<LeadHandoffRequest, "locale">;
};
