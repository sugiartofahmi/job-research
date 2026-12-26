export const SERPER_ERROR_CODE = {
	MISSING_API_KEY: "SERPER_MISSING_API_KEY",
	INVALID_URL: "SERPER_INVALID_URL",
	BAD_REQUEST: "SERPER_BAD_REQUEST",
	UNAUTHORIZED: "SERPER_UNAUTHORIZED",
	REQUEST_FAILED: "SERPER_REQUEST_FAILED",
	RATE_LIMITED: "SERPER_RATE_LIMITED",
	TIMEOUT: "SERPER_TIMEOUT",
	INVALID_RESPONSE: "SERPER_INVALID_RESPONSE",
} as const;

export type TSerperErrorCode =
	(typeof SERPER_ERROR_CODE)[keyof typeof SERPER_ERROR_CODE];

export const SERPER_DEFAULT_ENDPOINT = "https://google.serper.dev/search";
export const SERPER_API_KEY_HEADER = "X-API-KEY";
export const SERPER_DEFAULT_NUM_RESULTS = 10;
export const SERPER_DEFAULT_TIMEOUT_MS = 15_000;

export const HTTP_STATUS_BAD_REQUEST = 400;
export const HTTP_STATUS_UNAUTHORIZED = 401;
export const HTTP_STATUS_FORBIDDEN = 403;
export const HTTP_STATUS_RATE_LIMIT = 429;
export const HTTP_METHOD_POST = "POST";
export const CONTENT_TYPE_HEADER = "Content-Type";
export const MIME_JSON = "application/json";

export const ALLOWED_URL_PROTOCOLS: readonly string[] = ["https:", "http:"];
export const WWW_HOSTNAME_PREFIX = "www.";
export const SITE_QUERY_PREFIX = "site:";
export const SITE_QUERY_SEPARATOR = " OR ";
export const ABORT_ERROR_NAME = "AbortError";
export const TIMEOUT_ERROR_NAME = "TimeoutError";

export const TRACKING_QUERY_PARAMS: readonly string[] = [
	"utm_source",
	"utm_medium",
	"utm_campaign",
	"utm_term",
	"utm_content",
	"fbclid",
	"gclid",
	"ref",
	"trk",
	"trkInfo",
	"trackingId",
	"refId",
];
