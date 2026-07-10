import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  getMessages,
  getSamplePayload,
  labelStatus,
  labelStep,
  SAMPLE_PAYLOAD_EN,
  SAMPLE_PAYLOAD_JA,
} from "./i18n";
import { isValidEmail } from "./api";

describe("i18n", () => {
  it("defaults to English locale constant", () => {
    expect(DEFAULT_LOCALE).toBe("en");
  });

  it("returns English messages for en", () => {
    expect(getMessages("en").executeWorkflow).toBe("Execute workflow");
    expect(getMessages("en").title).toBe("API Integration Workflow");
  });

  it("returns Japanese messages for ja", () => {
    expect(getMessages("ja").executeWorkflow).toBe("ワークフローを実行");
    expect(getMessages("ja").loadSample).toBe("サンプルを読み込む");
  });

  it("provides locale-specific sample payloads", () => {
    expect(getSamplePayload("en")).toEqual(SAMPLE_PAYLOAD_EN);
    expect(getSamplePayload("ja")).toEqual(SAMPLE_PAYLOAD_JA);
    expect(SAMPLE_PAYLOAD_JA.fullName).toBe("山田 太郎");
  });

  it("labels workflow steps and statuses", () => {
    expect(labelStep("ja", "validate")).toBe("検証");
    expect(labelStatus("en", "retryable_failure")).toBe("Retryable failure");
    expect(labelStatus("ja", "permanent_failure")).toBe("恒久的な失敗");
  });
});

describe("api helpers", () => {
  it("validates email format", () => {
    expect(isValidEmail("alex@demo.local")).toBe(true);
    expect(isValidEmail("bad-email")).toBe(false);
    expect(isValidEmail("")).toBe(false);
  });
});
