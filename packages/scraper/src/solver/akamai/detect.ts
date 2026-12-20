import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

const AKAMAI_REFERENCE_PATTERN =
	/reference(?:&#32;|\s)(?:&#35;|#)18(?:&#46;|\.)/i;
const AKAMAI_EDGESUITE_PATTERN = /edgesuite(?:&#46;|\.)net/i;

export const AKAMAI_PATTERNS = [
	/ak_bmsc/i,
	/bm_sz/i,
	/bm_sv/i,
	/_abck/i,
	/akamai/i,
	/sec-cpt/i,
	/sec_cpt/i,
	AKAMAI_REFERENCE_PATTERN,
	AKAMAI_EDGESUITE_PATTERN,
];

export const detectAkamaiBlocked = (context: TDetectionContext): boolean => {
	const serverHeader = context.normalizedHeaders.server;
	const hasServerHeader = !!serverHeader;
	const isAkamaiServer =
		hasServerHeader && serverHeader.includes("akamaighost");
	const transformedHeader = context.normalizedHeaders["x-akamai-transformed"];
	const hasAkamaiTransformed = !!transformedHeader;
	const cacheStatusHeader = context.normalizedHeaders["akamai-cache-status"];
	const hasAkamaiCacheStatus = !!cacheStatusHeader;
	const referenceErrorHeader = context.normalizedHeaders["x-reference-error"];
	const hasReferenceErrorHeader = !!referenceErrorHeader;
	const referenceIdHeader = context.normalizedHeaders["x-akamai-reference-id"];
	const hasAkamaiReferenceId = !!referenceIdHeader;
	const traceIdHeader = context.normalizedHeaders["x-akamai-trace-id"];
	const hasAkamaiTraceId = !!traceIdHeader;
	const serverTimingHeader = context.normalizedHeaders["server-timing"];
	const hasServerTimingHeader = !!serverTimingHeader;
	const hasAkamaiServerTiming =
		hasServerTimingHeader && serverTimingHeader.includes("ak_p");
	const setCookieHeader = context.normalizedHeaders["set-cookie"];
	const hasSetCookieHeader = !!setCookieHeader;
	const hasAbckCookie =
		hasSetCookieHeader && setCookieHeader.includes("_abck=");
	const hasBmSzCookie =
		hasSetCookieHeader && setCookieHeader.includes("bm_sz=");
	const hasAkBmscCookie =
		hasSetCookieHeader && setCookieHeader.includes("ak_bmsc=");
	const hasAkamaiSetCookie = hasAbckCookie || hasBmSzCookie || hasAkBmscCookie;
	const hasAkamaiHeader =
		isAkamaiServer ||
		hasAkamaiTransformed ||
		hasAkamaiCacheStatus ||
		hasReferenceErrorHeader ||
		hasAkamaiReferenceId ||
		hasAkamaiTraceId ||
		hasAkamaiServerTiming ||
		hasAkamaiSetCookie;
	const hasAkamaiPattern = matchAnyPattern(AKAMAI_PATTERNS, context.html);
	return hasAkamaiPattern || hasAkamaiHeader;
};

export const detectAkamaiActive = (context: TDetectionContext): boolean => {
	const hasBmVerify = context.html.includes("bm-verify");
	const hasSecCpt = context.html.includes("sec-cpt");
	const hasAkamaiCookie = context.html.includes("ak_bmsc");
	const hasRefresh = context.html.includes("refresh");
	const isInterstitialAkamai =
		context.isInterstitialSize && hasAkamaiCookie && hasRefresh;
	const hasAkamaiReference = AKAMAI_REFERENCE_PATTERN.test(context.html);
	const hasEdgesuiteDomain = AKAMAI_EDGESUITE_PATTERN.test(context.html);
	const hasBlockMarker = hasAkamaiReference || hasEdgesuiteDomain;
	const isInterstitialBlock = context.isInterstitialSize && hasBlockMarker;
	const hasSecIfCpt = context.html.includes("sec-if-cpt-container");
	const hasAkamaiLogoClass = context.html.includes("scf-akamai-logo-sec-abc");
	const hasBehavioralTile = context.html.includes("sec-bc-tile-container");
	const hasBehavioralChallenge =
		hasSecIfCpt || hasAkamaiLogoClass || hasBehavioralTile;
	return (
		hasBmVerify ||
		hasSecCpt ||
		isInterstitialAkamai ||
		isInterstitialBlock ||
		hasBehavioralChallenge
	);
};
