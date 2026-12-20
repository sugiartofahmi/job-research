export const SCRAPER_ERROR_CODE = {
	INVALID_URL: "SCRAPER_INVALID_URL",
	FETCH_FAILED: "SCRAPER_FETCH_FAILED",
	CHALLENGE_UNSOLVED: "SCRAPER_CHALLENGE_UNSOLVED",
	TIMEOUT: "SCRAPER_TIMEOUT",
	CACHE_FAILED: "SCRAPER_CACHE_FAILED",
	ABORTED: "SCRAPER_ABORTED",
} as const;

export type TScraperErrorCode =
	(typeof SCRAPER_ERROR_CODE)[keyof typeof SCRAPER_ERROR_CODE];

export const CHALLENGE_VENDOR = {
	NATIVE: "native",
	CLOUDFLARE: "cloudflare",
	TURNSTILE: "turnstile",
	AKAMAI: "akamai",
	AWSWAF: "awswaf",
	DATADOME: "datadome",
	PERIMETERX: "perimeterx",
	IMPERVA: "imperva",
	KASADA: "kasada",
	ARKOSE: "arkose",
	GEETEST: "geetest",
	SHAPE: "shape",
	RADWARE: "radware",
	F5ASM: "f5asm",
	SIGNALSCIENCES: "signalsciences",
	SUCURI: "sucuri",
	ALIBABA: "alibaba",
	TENCENT: "tencent",
	BDTURING: "bdturing",
	CAPTCHA: "captcha",
	GENERIC: "generic",
	NONE: "none",
} as const;

export type TChallengeVendor =
	(typeof CHALLENGE_VENDOR)[keyof typeof CHALLENGE_VENDOR];

export const HTTP_STATUS_OK = 200;
export const HTTP_STATUS_UNAUTHORIZED = 401;
export const HTTP_STATUS_FORBIDDEN = 403;
export const HTTP_STATUS_NOT_FOUND = 404;
export const HTTP_STATUS_GONE = 410;
export const HTTP_STATUS_RATE_LIMITED = 429;
export const HTTP_STATUS_LINKEDIN_DENIED = 999;

export const ABORT_EVENT_NAME = "abort";
export const MAX_CHALLENGE_PASSES = 2;

export const CLASSIFIER_DEFAULT_MIN_CONTENT_CHARS = 200;
export const CLASSIFIER_MAX_SOFT_CHECK_CHARS = 1_500;

export const PAGE_CLASSIFICATION = {
	SUCCESS: "success",
	BLOCKED: "blocked",
	AUTH_REQUIRED: "auth_required",
	NOT_FOUND: "not_found",
	EMPTY_CONTENT: "empty_content",
} as const;

export type TPageClassificationStatus =
	(typeof PAGE_CLASSIFICATION)[keyof typeof PAGE_CLASSIFICATION];

export const PAGE_CLASSIFICATION_REASON = {
	OK: "Page content verified",
	VENDOR_CHALLENGE: "Blocked by anti-bot challenge",
	BLOCKED_STATUS: "Blocked HTTP status returned",
	SOFT_BLOCK_CONTENT: "Soft-block detected in page content",
	AUTH_STATUS: "Authentication required (HTTP 401)",
	AUTH_REDIRECT: "Redirected to login or authwall page",
	AUTH_CONTENT: "Login wall detected in page content",
	NOT_FOUND_STATUS: "Page not found (HTTP 404/410)",
	NOT_FOUND_CONTENT: "Not-found message detected in page content",
	UNEXPECTED_STATUS: "Unexpected non-200 HTTP status",
	EMPTY_MARKDOWN: "Extracted content below minimum threshold",
} as const;

export const SCRAPER_ERROR_MESSAGE = {
	EMPTY_URL: "URL cannot be empty",
} as const;

export const SCRAPER_CACHE_PREFIX = "scraper:session:";
export const SCRAPER_DEFAULT_SESSION_TTL_SECONDS = 1_800;
export const SCRAPER_LOGGER_SERVICE = "scraper";
export const SCRAPER_DEFAULT_LOG_ENV = "production";

export const NORMALIZER_MAX_MARKDOWN_CHARS = 30_000;
export const NORMALIZER_MIN_MAIN_TEXT_CHARS = 100;

export const NOISE_ELEMENT_SELECTORS: readonly string[] = [
	"script",
	"style",
	"noscript",
	"svg",
	"iframe",
	"canvas",
	"template",
	"nav",
	"header",
	"footer",
	"aside",
];

export const MAIN_CONTENT_SELECTORS: readonly string[] = [
	"main",
	"article",
	'[role="main"]',
];

export const JSON_LD_SCRIPT_SELECTOR = 'script[type="application/ld+json"]';
export const MAILTO_PREFIX = "mailto:";
export const MAILTO_LINK_SELECTOR = 'a[href^="mailto:"]';
