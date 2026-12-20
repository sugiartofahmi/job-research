import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const JS_CHALLENGE_PATTERNS = [
	/js_challenge/i,
	/jsc_token/i,
	/jsc_orig_r/i,
	/prove your humanity/i,
	/checking if the site connection is secure/i,
	/enable javascript and cookies to continue/i,
	/just a moment\.\.\./i,
	/please enable js and disable any ad blocker/i,
	/__blnChallengeStore/i,
	/\.well-known\/baleen\/challengejs/i,
];

export const AUTHWALL_PATTERNS = [
	/auth_wall/i,
	/\/authwall\?trk=/i,
	/join to view full profile/i,
];

export const SOFT_BLOCK_PATTERNS = [
	/<title[^>]*>\s*access denied\s*<\/title>/i,
	/<title[^>]*>\s*bot or not\??\s*<\/title>/i,
	/<title[^>]*>[^<]*pardon our interruption[^<]*<\/title>/i,
	/<title[^>]*>\s*you have been blocked\s*<\/title>/i,
	/<title[^>]*>[^<]*\bblocked\b[^<]*<\/title>/i,
	/<title[^>]*>[^<]*are you a (?:robot|human)\??[^<]*<\/title>/i,
	/pardon our interruption/i,
	/you don't have permission to access/i,
];

export const detectNativeBlocked = (context: TDetectionContext): boolean => {
	const isJavaScriptChallenge = matchAnyPattern(
		JS_CHALLENGE_PATTERNS,
		context.html,
	);
	const isBrowserHydrationNeeded =
		isJavaScriptChallenge && context.isInterstitialSize;
	if (isBrowserHydrationNeeded) {
		return true;
	}

	const isAuthwall = matchAnyPattern(AUTHWALL_PATTERNS, context.html);
	if (isAuthwall) {
		return true;
	}

	const isUnauthorizedStatus = context.statusCode === 401;
	const isForbiddenStatus = context.statusCode === 403;
	const isNotAcceptableStatus = context.statusCode === 406;
	const isRateLimitedStatus = context.statusCode === 429;
	const isServiceUnavailableStatus = context.statusCode === 503;
	const isAcceptedStatus = context.statusCode === 202;
	const isCustomBlockedStatus = context.statusCode === 999;
	const isClientGateStatus =
		isUnauthorizedStatus ||
		isForbiddenStatus ||
		isNotAcceptableStatus ||
		isRateLimitedStatus;
	const isServerOrChallengeGateStatus =
		isServiceUnavailableStatus || isAcceptedStatus || isCustomBlockedStatus;
	const isAccessGateStatus =
		isClientGateStatus || isServerOrChallengeGateStatus;
	return isAccessGateStatus;
};

export const detectNativeActive = (context: TDetectionContext): boolean => {
	const trimmedHtml = context.html.trim();
	const isOkStatus = context.statusCode === 200;
	const isEmptyBody = trimmedHtml.length === 0;
	const isEmptyDocument = isOkStatus && isEmptyBody;
	if (isEmptyDocument) {
		return true;
	}

	const hasJavaScriptChallengeMarker = matchAnyPattern(
		JS_CHALLENGE_PATTERNS,
		context.html,
	);
	const isBrowserHydrationNeeded =
		context.isInterstitialSize && hasJavaScriptChallengeMarker;
	if (isBrowserHydrationNeeded) {
		return true;
	}

	const hasSoftBlockMarker = matchAnyPattern(SOFT_BLOCK_PATTERNS, context.html);
	const isSoftBlockInterstitial =
		context.isInterstitialSize && hasSoftBlockMarker;
	return isSoftBlockInterstitial;
};
