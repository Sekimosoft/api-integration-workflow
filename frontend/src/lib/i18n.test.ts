import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  getMessages,
  getSamplePayload,
  labelStatus,
  labelStep,
  SAMPLE_PAYLOAD_EN,
  SAMPLE_PAYLOAD_JA,
  translateStepDetail,
} from "./i18n";
import { formatApiError, isValidEmail } from "./api";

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

  it("translates step detail strings for Japanese UI", () => {
    expect(translateStepDetail("ja", "Input validated.")).toBe("入力を検証しました。");
    expect(translateStepDetail("ja", "Lead transformed to CRM format.")).toBe(
      "リードをCRM形式に変換しました。"
    );
    expect(translateStepDetail("ja", "CRM contact created: crm-abc.")).toBe(
      "CRMコンタクトを作成しました: crm-abc。"
    );
    expect(translateStepDetail("en", "Input validated.")).toBe("Input validated.");
  });
});

describe("api helpers", () => {
  it("validates email format", () => {
    expect(isValidEmail("alex@demo.local")).toBe(true);
    expect(isValidEmail("bad-email")).toBe(false);
    expect(isValidEmail("")).toBe(false);
  });

  it("maps network failures to localized connection message", () => {
    const err = new TypeError("Failed to fetch");
    expect(formatApiError(err, "en")).toContain("Unable to connect");
    expect(formatApiError(err, "ja")).toContain("デモAPIに接続できませんでした");
  });
});
