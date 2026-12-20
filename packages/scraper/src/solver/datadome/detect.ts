import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const DATADOME_STRONG_PATTERNS = [
	/geo\.captcha-delivery\.com/i,
	/ct\.captcha-delivery\.com/i,
	/window\.dd\s*=/i,
];

export const DATADOME_WEAK_PATTERNS = [/datadome/i];

export const DATADOME_PATTERNS = [
	...DATADOME_STRONG_PATTERNS,
	...DATADOME_WEAK_PATTERNS,
];

export const detectDatadomeBlocked = (context: TDetectionContext): boolean => {
	const datadomeHeader = context.normalizedHeaders["x-datadome"];
	const hasDatadomeHeader = !!datadomeHeader;
	const hasStrongDatadomePattern = matchAnyPattern(
		DATADOME_STRONG_PATTERNS,
		context.html,
	);
	const hasGenericDatadomeWord = matchAnyPattern(
		DATADOME_WEAK_PATTERNS,
		context.html,
	);
	const isInterstitialDatadome =
		context.isInterstitialSize && hasGenericDatadomeWord;
	return (
		hasDatadomeHeader || hasStrongDatadomePattern || isInterstitialDatadome
	);
};

export const detectDatadomeActive = (context: TDetectionContext): boolean => {
	const hasGeoCaptcha = context.html.includes("geo.captcha-delivery.com");
	const hasCtCaptcha = context.html.includes("ct.captcha-delivery.com");
	const datadomeHeader = context.normalizedHeaders["x-datadome"];
	const isProtectedHeader = datadomeHeader === "protected";
	const hasDatadomeMarker = context.html.includes("datadome");
	const isInterstitialProtected =
		context.isInterstitialSize && isProtectedHeader && hasDatadomeMarker;
	return hasGeoCaptcha || hasCtCaptcha || isInterstitialProtected;
};
