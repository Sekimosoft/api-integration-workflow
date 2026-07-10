export type Locale = "en" | "ja";

export const DEFAULT_LOCALE: Locale = "en";

export type Messages = {
  brand: string;
  title: string;
  description: string;
  sectionInput: string;
  sectionResult: string;
  idempotencyKey: string;
  fullName: string;
  email: string;
  company: string;
  qualificationScore: string;
  notes: string;
  loadSample: string;
  executeWorkflow: string;
  executing: string;
  executionResult: string;
  executionId: string;
  correlationId: string;
  status: string;
  duplicate: string;
  crmContactId: string;
  notificationId: string;
  stepTimeline: string;
  copyAuditLog: string;
  copied: string;
  copyFailed: string;
  auditLog: string;
  footer: string;
  errUnexpected: string;
  errApiConnection: string;
  errEmpty: string;
  errInvalidEmail: string;
  errScoreRange: string;
  statusSuccess: string;
  statusRetryable: string;
  statusPermanent: string;
  stepValidate: string;
  stepTransformCrm: string;
  stepSendCrm: string;
  stepTransformNotification: string;
  stepSendNotification: string;
  langSwitchLabel: string;
  langEn: string;
  langJa: string;
};

const en: Messages = {
  brand: "Sekimosoft · Portfolio Demo",
  title: "API Integration Workflow",
  description:
    "Qualified lead handoff — validate input, transform payloads, call mock CRM and notification APIs, and return a full audit trail.",
  sectionInput: "1. Lead input",
  sectionResult: "2. Execution result",
  idempotencyKey: "Idempotency key",
  fullName: "Full name",
  email: "Email",
  company: "Company",
  qualificationScore: "Qualification score (0–100)",
  notes: "Notes",
  loadSample: "Load sample",
  executeWorkflow: "Execute workflow",
  executing: "Running workflow…",
  executionResult: "Workflow execution",
  executionId: "Execution ID",
  correlationId: "Correlation ID",
  status: "Status",
  duplicate: "Duplicate request (cached result)",
  crmContactId: "CRM contact ID",
  notificationId: "Notification ID",
  stepTimeline: "Step timeline",
  copyAuditLog: "Copy audit log",
  copied: "Copied to clipboard",
  copyFailed: "Copy failed — select JSON manually",
  auditLog: "Audit log (JSON)",
  footer:
    "Fictional demo data only. Mock external APIs — no real API keys. EN / JP UI toggle in header.",
  errUnexpected: "Workflow request failed. Please try again.",
  errApiConnection:
    "Unable to connect to the demo API. Please try again after the service starts.",
  errEmpty: "Please fill in all required fields.",
  errInvalidEmail: "Please enter a valid email address.",
  errScoreRange: "Qualification score must be between 0 and 100.",
  statusSuccess: "Success",
  statusRetryable: "Retryable failure",
  statusPermanent: "Permanent failure",
  stepValidate: "Validate",
  stepTransformCrm: "Transform → CRM",
  stepSendCrm: "Send → CRM",
  stepTransformNotification: "Transform → Notification",
  stepSendNotification: "Send → Notification",
  langSwitchLabel: "Language",
  langEn: "EN",
  langJa: "JP",
};

const ja: Messages = {
  brand: "Sekimosoft · ポートフォリオデモ",
  title: "API連携ワークフロー",
  description:
    "適格リードの引き渡し — 入力検証、ペイロード変換、モックCRM・通知API呼び出し、監査ログ付きレスポンス。",
  sectionInput: "1. リード入力",
  sectionResult: "2. 実行結果",
  idempotencyKey: "冪等性キー",
  fullName: "氏名",
  email: "メール",
  company: "会社名",
  qualificationScore: "適格スコア（0〜100）",
  notes: "メモ",
  loadSample: "サンプルを読み込む",
  executeWorkflow: "ワークフローを実行",
  executing: "ワークフロー実行中…",
  executionResult: "ワークフロー実行",
  executionId: "実行ID",
  correlationId: "相関ID",
  status: "ステータス",
  duplicate: "重複リクエスト（キャッシュ結果）",
  crmContactId: "CRMコンタクトID",
  notificationId: "通知ID",
  stepTimeline: "ステップタイムライン",
  copyAuditLog: "監査ログをコピー",
  copied: "クリップボードにコピーしました",
  copyFailed: "コピーに失敗しました — JSONを手動で選択してください",
  auditLog: "監査ログ（JSON）",
  footer:
    "架空のデモデータのみ。モック外部API — 実APIキー不要。ヘッダーで EN / JP 切替。",
  errUnexpected: "ワークフローリクエストに失敗しました。もう一度お試しください。",
  errApiConnection:
    "デモAPIに接続できませんでした。サービス起動後に、もう一度お試しください。",
  errEmpty: "必須項目を入力してください。",
  errInvalidEmail: "有効なメールアドレスを入力してください。",
  errScoreRange: "適格スコアは0〜100の範囲で指定してください。",
  statusSuccess: "成功",
  statusRetryable: "再試行可能な失敗",
  statusPermanent: "恒久的な失敗",
  stepValidate: "検証",
  stepTransformCrm: "変換 → CRM",
  stepSendCrm: "送信 → CRM",
  stepTransformNotification: "変換 → 通知",
  stepSendNotification: "送信 → 通知",
  langSwitchLabel: "言語",
  langEn: "EN",
  langJa: "JP",
};

const MESSAGES: Record<Locale, Messages> = { en, ja };

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}

export function labelStep(locale: Locale, stepName: string): string {
  const t = getMessages(locale);
  const map: Record<string, string> = {
    validate: t.stepValidate,
    transform_crm: t.stepTransformCrm,
    send_crm: t.stepSendCrm,
    transform_notification: t.stepTransformNotification,
    send_notification: t.stepSendNotification,
  };
  return map[stepName] ?? stepName;
}

export function labelStatus(locale: Locale, status: string): string {
  const t = getMessages(locale);
  if (status === "success") return t.statusSuccess;
  if (status === "retryable_failure") return t.statusRetryable;
  if (status === "permanent_failure") return t.statusPermanent;
  return status;
}

export const SAMPLE_PAYLOAD_EN = {
  idempotencyKey: "demo-handoff-001",
  fullName: "Alex Morgan",
  email: "alex.morgan@northwind-demo.local",
  company: "Northwind Analytics",
  qualificationScore: 82,
  notes: "Requested demo and pricing for 80 seats.",
};

export const SAMPLE_PAYLOAD_JA = {
  idempotencyKey: "demo-handoff-ja-001",
  fullName: "山田 太郎",
  email: "taro.yamada@yamada-kaikei-demo.local",
  company: "山田会計事務所",
  qualificationScore: 76,
  notes: "問い合わせ自動化のデモ希望。retry-demo で再試行デモも可能。",
};

export function getSamplePayload(locale: Locale) {
  return locale === "ja" ? SAMPLE_PAYLOAD_JA : SAMPLE_PAYLOAD_EN;
}

const STEP_DETAIL_EXACT_JA: Record<string, string> = {
  "Input validated.": "入力を検証しました。",
  "Validation failed.": "検証に失敗しました。",
  "Lead transformed to CRM format.": "リードをCRM形式に変換しました。",
  "CRM result transformed to notification.": "CRM結果を通知形式に変換しました。",
  "Company is blocked from CRM import.": "この会社はCRM取り込みがブロックされています。",
  "Notifications blocked for this company.": "この会社への通知はブロックされています。",
  "Notification service temporarily unavailable.": "通知サービスが一時的に利用できません。",
  "External service request timed out.": "外部サービスへのリクエストがタイムアウトしました。",
  "External service is unavailable.": "外部サービスが利用できません。",
  "External service request failed.": "外部サービスへのリクエストに失敗しました。",
  "Duplicate external reference without matching idempotency key.":
    "冪等性キーが一致しない重複参照です。",
};

const STEP_DETAIL_PATTERNS_JA: Array<{ pattern: RegExp; replace: (match: RegExpMatchArray) => string }> =
  [
    {
      pattern: /^CRM contact created: (.+)\.$/,
      replace: (m) => `CRMコンタクトを作成しました: ${m[1]}。`,
    },
    {
      pattern: /^Notification sent: (.+)\.$/,
      replace: (m) => `通知を送信しました: ${m[1]}。`,
    },
    {
      pattern: /^External service returned status (\d+)\.$/,
      replace: (m) => `外部サービスがステータス ${m[1]} を返しました。`,
    },
  ];

/** UI-only translation for backend step detail strings. Audit JSON stays English. */
export function translateStepDetail(locale: Locale, detail: string): string {
  if (locale === "en") return detail;
  if (STEP_DETAIL_EXACT_JA[detail]) return STEP_DETAIL_EXACT_JA[detail];
  for (const { pattern, replace } of STEP_DETAIL_PATTERNS_JA) {
    const match = detail.match(pattern);
    if (match) return replace(match);
  }
  return detail;
}

/** UI-only translation for top-level workflow error messages. */
export function translateResponseError(locale: Locale, error: string): string {
  if (locale === "en") return error;
  return translateStepDetail(locale, error);
}
