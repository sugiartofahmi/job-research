import type { TDetectionContext } from "../domain/index.ts";

const INTERSTITIAL_SIZE_LIMIT_BYTES = 32768;

const normalizeHeaders = (
	headers?: Record<string, string>,
): Record<string, string> => {
	const result: Record<string, string> = {};
	const isHeadersMissing = !headers;
	if (isHeadersMissing) {
		return result;
	}
	const entries = Object.entries(headers);
	for (const [headerName, headerValue] of entries) {
		const lowerKey = headerName.toLowerCase();
		const lowerValue = headerValue.toLowerCase();
		result[lowerKey] = lowerValue;
	}
	return result;
};

export const buildDetectionContext = (
	statusCode: number,
	html: string,
	headers?: Record<string, string>,
): TDetectionContext => {
	const normalizedHeaders = normalizeHeaders(headers);
	const isInterstitialSize = html.length < INTERSTITIAL_SIZE_LIMIT_BYTES;
	return {
		statusCode: statusCode,
		html: html,
		normalizedHeaders: normalizedHeaders,
		isInterstitialSize: isInterstitialSize,
	};
};

export const isChallengeBlockedStatus = (statusCode: number): boolean => {
	const isErrorStatus = statusCode >= 400 && statusCode <= 599;
	const isPendingChallenge = statusCode === 202;
	const isCustomBlocked = statusCode === 999;
	const isBlockedStatus =
		isErrorStatus || isPendingChallenge || isCustomBlocked;
	return isBlockedStatus;
};

export const createVendorDetects = (
	detectBlocked: (context: TDetectionContext) => boolean,
	detectActive?: (context: TDetectionContext) => boolean,
): ((
	statusCode: number,
	html: string,
	headers?: Record<string, string>,
) => boolean) => {
	return (
		statusCode: number,
		html: string,
		headers?: Record<string, string>,
	): boolean => {
		const context = buildDetectionContext(statusCode, html, headers);
		const isBlockedStatus = isChallengeBlockedStatus(statusCode);
		if (isBlockedStatus) {
			const isBlockedMatched = detectBlocked(context);
			return isBlockedMatched;
		}
		const isMissingDetectActive = !detectActive;
		if (isMissingDetectActive) {
			return false;
		}
		const isActiveMatched = detectActive(context);
		return isActiveMatched;
	};
};
