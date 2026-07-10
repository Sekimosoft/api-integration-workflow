import re

from app.models.schemas import LeadHandoffRequest, Locale, ValidationIssue

_EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

_MESSAGES: dict[str, dict[str, str]] = {
    "en": {
        "fullName": "Full name is required.",
        "email": "A valid email address is required.",
        "company": "Company name is required.",
        "qualificationScore": "Qualification score must be between 0 and 100.",
        "idempotencyKey": "Idempotency key is required.",
    },
    "ja": {
        "fullName": "氏名は必須です。",
        "email": "有効なメールアドレスを入力してください。",
        "company": "会社名は必須です。",
        "qualificationScore": "適格スコアは0〜100の範囲で指定してください。",
        "idempotencyKey": "冪等性キーは必須です。",
    },
}


def _msg(locale: Locale, field: str) -> str:
    lang = locale.value if isinstance(locale, Locale) else str(locale)
    return _MESSAGES.get(lang, _MESSAGES["en"]).get(field, "Invalid value.")


def validate_lead(request: LeadHandoffRequest) -> list[ValidationIssue]:
    issues: list[ValidationIssue] = []

    if not request.full_name.strip():
        issues.append(ValidationIssue(field="fullName", message=_msg(request.locale, "fullName")))

    email = request.email.strip()
    if not email or not _EMAIL_PATTERN.match(email):
        issues.append(ValidationIssue(field="email", message=_msg(request.locale, "email")))

    if not request.company.strip():
        issues.append(ValidationIssue(field="company", message=_msg(request.locale, "company")))

    if request.qualification_score < 0 or request.qualification_score > 100:
        issues.append(
            ValidationIssue(
                field="qualificationScore",
                message=_msg(request.locale, "qualificationScore"),
            )
        )

    if not request.idempotency_key.strip():
        issues.append(
            ValidationIssue(field="idempotencyKey", message=_msg(request.locale, "idempotencyKey"))
        )

    return issues
