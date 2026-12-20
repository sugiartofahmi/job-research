import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const GEETEST_PATTERNS = [
	/gt\.js/i,
	/geetest\.com/i,
	/geetest_/i,
	/class="geetest_/i,
	/id="geetest_/i,
	/geetest_holder/i,
	/geetest_radar/i,
];

export const detectGeetestBlocked = (context: TDetectionContext): boolean => {
	const geetestPrefixHeader = context.normalizedHeaders["x-geetest-"];
	const geetestHeader = context.normalizedHeaders.geetest;
	const hasGeetestPrefixHeader = !!geetestPrefixHeader;
	const hasGeetestDirectHeader = !!geetestHeader;
	const hasGeetestHeader = hasGeetestPrefixHeader || hasGeetestDirectHeader;
	const hasGeetestPattern = matchAnyPattern(GEETEST_PATTERNS, context.html);
	return hasGeetestPattern || hasGeetestHeader;
};

export const detectGeetestActive = (context: TDetectionContext): boolean => {
	const hasHolderClass = context.html.includes('class="geetest_holder"');
	const hasHolderId = context.html.includes('id="geetest_holder"');
	const hasRadar = context.html.includes("geetest_radar");
	return hasHolderClass || hasHolderId || hasRadar;
};
