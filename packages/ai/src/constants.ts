export const AI_PROVIDER_TYPE = {
	GEMINI: "gemini",
	CUSTOM: "custom",
} as const;

export type TAiProviderType =
	(typeof AI_PROVIDER_TYPE)[keyof typeof AI_PROVIDER_TYPE];

export const AI_ERROR_CODE = {
	NOT_CONFIGURED: "AI_NOT_CONFIGURED",
	MISSING_API_KEY: "AI_MISSING_API_KEY",
	REQUEST_FAILED: "AI_REQUEST_FAILED",
	RATE_LIMITED: "AI_RATE_LIMITED",
	TIMEOUT: "AI_TIMEOUT",
	INVALID_RESPONSE: "AI_INVALID_RESPONSE",
	SCHEMA_VALIDATION_FAILED: "AI_SCHEMA_VALIDATION_FAILED",
} as const;

export type TAiErrorCode = (typeof AI_ERROR_CODE)[keyof typeof AI_ERROR_CODE];

export const GEMINI_DEFAULT_BASE_URL =
	"https://generativelanguage.googleapis.com/v1beta";
export const GEMINI_DEFAULT_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_FALLBACK_MODELS: readonly string[] = ["gemini-3.8-flash"];
export const DEFAULT_AI_TIMEOUT_MS = 60_000;
export const DEFAULT_AI_TEMPERATURE = 0.2;

export const MIME_TYPE = {
	JSON: "application/json",
	PDF: "application/pdf",
} as const;

export const HTTP_STATUS_RATE_LIMIT = 429;
export const GEMINI_API_KEY_HEADER = "x-goog-api-key";
export const HTTP_METHOD_POST = "POST";
export const CONTENT_TYPE_HEADER = "Content-Type";
export const ROLE_USER = "user";
export const FENCE_JSON_PREFIX = "```json";
export const FENCE_GENERIC_PREFIX = "```";
