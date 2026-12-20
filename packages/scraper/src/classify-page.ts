import {
	CHALLENGE_VENDOR,
	CLASSIFIER_DEFAULT_MIN_CONTENT_CHARS,
	CLASSIFIER_MAX_SOFT_CHECK_CHARS,
	HTTP_STATUS_FORBIDDEN,
	HTTP_STATUS_GONE,
	HTTP_STATUS_LINKEDIN_DENIED,
	HTTP_STATUS_NOT_FOUND,
	HTTP_STATUS_OK,
	HTTP_STATUS_RATE_LIMITED,
	HTTP_STATUS_UNAUTHORIZED,
	PAGE_CLASSIFICATION,
	PAGE_CLASSIFICATION_REASON,
	type TChallengeVendor,
} from "./constants.ts";
import type { TPageClassification } from "./types.ts";

export type TClassifyPageInput = {
	status: number;
	finalUrl: string;
	vendor: TChallengeVendor;
	pageTitle: string;
	markdown: string;
	minContentChars?: number;
};

const BLOCKED_STATUS_CODES: readonly number[] = [
	HTTP_STATUS_FORBIDDEN,
	HTTP_STATUS_RATE_LIMITED,
	HTTP_STATUS_LINKEDIN_DENIED,
];

const NOT_FOUND_STATUS_CODES: readonly number[] = [
	HTTP_STATUS_NOT_FOUND,
	HTTP_STATUS_GONE,
];

const AUTH_URL_SEGMENTS: readonly string[] = [
	"/login",
	"/signin",
	"/sign-in",
	"/authwall",
	"/uas/login",
];

const SOFT_BLOCK_PATTERNS: readonly RegExp[] = [
	/\bblocked\b/i,
	/access denied/i,
	/just a moment/i,
	/pardon our interruption/i,
	/attention required/i,
	/\bcaptcha\b/i,
];

const AUTH_CONTENT_PATTERNS: readonly RegExp[] = [
	/sign in to view/i,
	/log in to continue/i,
	/join to view/i,
];

const NOT_FOUND_CONTENT_PATTERNS: readonly RegExp[] = [
	/page not found/i,
	/404 not found/i,
	/no longer available/i,
	/\bnot found\b/i,
];

const matchesAnyPattern = (
	patterns: readonly RegExp[],
	text: string,
): boolean => {
	for (const pattern of patterns) {
		const isMatched = pattern.test(text);
		if (isMatched) {
			return true;
		}
	}
	return false;
};

const extractPathname = (rawUrl: string): string => {
	const isValidUrl = URL.canParse(rawUrl);
	if (!isValidUrl) {
		return "";
	}
	const parsed = new URL(rawUrl);
	return parsed.pathname.toLowerCase();
};

export const classifyPage = (
	input: TClassifyPageInput,
): TPageClassification => {
	const minContentChars =
		input.minContentChars ?? CLASSIFIER_DEFAULT_MIN_CONTENT_CHARS;
	const trimmedMarkdown = input.markdown.trim();
	const combinedText = `${input.pageTitle}\n${trimmedMarkdown}`;
	const isShortContent =
		trimmedMarkdown.length <= CLASSIFIER_MAX_SOFT_CHECK_CHARS;

	const hasActiveVendor = input.vendor !== CHALLENGE_VENDOR.NONE;
	if (hasActiveVendor) {
		return {
			status: PAGE_CLASSIFICATION.BLOCKED,
			reason: `${PAGE_CLASSIFICATION_REASON.VENDOR_CHALLENGE} (${input.vendor})`,
		};
	}

	const isBlockedStatus = BLOCKED_STATUS_CODES.includes(input.status);
	if (isBlockedStatus) {
		return {
			status: PAGE_CLASSIFICATION.BLOCKED,
			reason: `${PAGE_CLASSIFICATION_REASON.BLOCKED_STATUS} (${input.status})`,
		};
	}

	const hasSoftBlockMarker = matchesAnyPattern(
		SOFT_BLOCK_PATTERNS,
		combinedText,
	);
	const isSoftBlocked = isShortContent && hasSoftBlockMarker;
	if (isSoftBlocked) {
		return {
			status: PAGE_CLASSIFICATION.BLOCKED,
			reason: PAGE_CLASSIFICATION_REASON.SOFT_BLOCK_CONTENT,
		};
	}

	const isUnauthorizedStatus = input.status === HTTP_STATUS_UNAUTHORIZED;
	if (isUnauthorizedStatus) {
		return {
			status: PAGE_CLASSIFICATION.AUTH_REQUIRED,
			reason: PAGE_CLASSIFICATION_REASON.AUTH_STATUS,
		};
	}

	const pathname = extractPathname(input.finalUrl);
	const isAuthUrl = AUTH_URL_SEGMENTS.some((segment) =>
		pathname.includes(segment),
	);
	if (isAuthUrl) {
		return {
			status: PAGE_CLASSIFICATION.AUTH_REQUIRED,
			reason: PAGE_CLASSIFICATION_REASON.AUTH_REDIRECT,
		};
	}

	const hasAuthMarker = matchesAnyPattern(AUTH_CONTENT_PATTERNS, combinedText);
	const isAuthWall = isShortContent && hasAuthMarker;
	if (isAuthWall) {
		return {
			status: PAGE_CLASSIFICATION.AUTH_REQUIRED,
			reason: PAGE_CLASSIFICATION_REASON.AUTH_CONTENT,
		};
	}

	const isNotFoundStatus = NOT_FOUND_STATUS_CODES.includes(input.status);
	if (isNotFoundStatus) {
		return {
			status: PAGE_CLASSIFICATION.NOT_FOUND,
			reason: PAGE_CLASSIFICATION_REASON.NOT_FOUND_STATUS,
		};
	}

	const hasNotFoundMarker = matchesAnyPattern(
		NOT_FOUND_CONTENT_PATTERNS,
		combinedText,
	);
	const isSoftNotFound = isShortContent && hasNotFoundMarker;
	if (isSoftNotFound) {
		return {
			status: PAGE_CLASSIFICATION.NOT_FOUND,
			reason: PAGE_CLASSIFICATION_REASON.NOT_FOUND_CONTENT,
		};
	}

	const isOkStatus = input.status === HTTP_STATUS_OK;
	if (!isOkStatus) {
		return {
			status: PAGE_CLASSIFICATION.EMPTY_CONTENT,
			reason: `${PAGE_CLASSIFICATION_REASON.UNEXPECTED_STATUS} (${input.status})`,
		};
	}

	const isBelowMinLength = trimmedMarkdown.length < minContentChars;
	if (isBelowMinLength) {
		return {
			status: PAGE_CLASSIFICATION.EMPTY_CONTENT,
			reason: PAGE_CLASSIFICATION_REASON.EMPTY_MARKDOWN,
		};
	}

	return {
		status: PAGE_CLASSIFICATION.SUCCESS,
		reason: PAGE_CLASSIFICATION_REASON.OK,
	};
};
