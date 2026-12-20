import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const KASADA_PATTERNS = [
	/x-kpsdk-ct/i,
	/x-kpsdk-cd/i,
	/kpsdk/i,
	/149e9513-01fa-4fb0-8245-081e7d25e012/i,
	/ips\.js/i,
];

export const detectKasadaBlocked = (context: TDetectionContext): boolean => {
	const kasadaHeader = context.normalizedHeaders["x-kpsdk-ct"];
	const hasKasadaHeader = !!kasadaHeader;
	const hasKasadaPattern = matchAnyPattern(KASADA_PATTERNS, context.html);
	return hasKasadaPattern || hasKasadaHeader;
};

export const detectKasadaActive = (context: TDetectionContext): boolean => {
	const hasKasadaEndpoint = context.html.includes(
		"149e9513-01fa-4fb0-8245-081e7d25e012",
	);
	const hasIpsScript = context.html.includes("ips.js");
	const hasKasadaSdkMarker = context.html.includes("kpsdk");
	const isInterstitialKasada =
		context.isInterstitialSize && hasIpsScript && hasKasadaSdkMarker;
	return hasKasadaEndpoint || isInterstitialKasada;
};
