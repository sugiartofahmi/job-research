import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const IMPERVA_PATTERNS = [
	/incap_ses/i,
	/_visid_incap/i,
	/___utmvc/i,
	/incapsula/i,
	/imperva/i,
	/x-iinfo/i,
];

export const detectImpervaBlocked = (context: TDetectionContext): boolean => {
	const infoHeader = context.normalizedHeaders["x-iinfo"];
	const hasImpervaInfo = !!infoHeader;
	const cdnHeader = context.normalizedHeaders["x-cdn"];
	const hasCdnHeader = !!cdnHeader;
	const isImpervaCdn = hasCdnHeader && cdnHeader.includes("imperva");
	const hasImpervaHeader = hasImpervaInfo || isImpervaCdn;
	const hasImpervaPattern = matchAnyPattern(IMPERVA_PATTERNS, context.html);
	return hasImpervaPattern || hasImpervaHeader;
};
