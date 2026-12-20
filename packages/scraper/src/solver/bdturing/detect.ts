import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const BDTURING_PATTERNS = [
	/verify\.snssdk\.com/i,
	/bdturing/i,
	/secsdk/i,
	/x-secsdk-csrf-token/i,
	/verify_center/i,
	/ttnetCookieStore/i,
];

export const detectBdturingBlocked = (context: TDetectionContext): boolean => {
	const secSdkCsrfTokenHeader =
		context.normalizedHeaders["x-secsdk-csrf-token"];
	const hasSecSdkCsrfTokenHeader = !!secSdkCsrfTokenHeader;
	const tikTokAntiTokenHeader = context.normalizedHeaders["x-tt-anti-token"];
	const hasTikTokAntiTokenHeader = !!tikTokAntiTokenHeader;
	const hasBdturingHeader =
		hasSecSdkCsrfTokenHeader || hasTikTokAntiTokenHeader;
	const hasBdturingPattern = matchAnyPattern(BDTURING_PATTERNS, context.html);
	const isBlocked = hasBdturingPattern || hasBdturingHeader;
	return isBlocked;
};

export const detectBdturingActive = (context: TDetectionContext): boolean => {
	const hasVerifySnssdkDomain = context.html.includes("verify.snssdk.com");
	const hasBdturingMarker = context.html.includes("bdturing");
	const isActive = hasVerifySnssdkDomain && hasBdturingMarker;
	return isActive;
};
