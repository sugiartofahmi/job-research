import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const RADWARE_PATTERNS = [
	/ss_uuid/i,
	/__ss_ident/i,
	/shieldsquare/i,
	/radware/i,
	/cdn\.shieldsquare\.com/i,
	/ss_challenge/i,
];

export const detectRadwareBlocked = (context: TDetectionContext): boolean => {
	const shieldSquareHeader = context.normalizedHeaders["x-shieldsquare"];
	const hasShieldSquareHeader = !!shieldSquareHeader;
	const radwarePrefixHeader = context.normalizedHeaders["x-radware-"];
	const hasRadwarePrefixHeader = !!radwarePrefixHeader;
	const hasRadwareHeader = hasShieldSquareHeader || hasRadwarePrefixHeader;
	const hasRadwarePattern = matchAnyPattern(RADWARE_PATTERNS, context.html);
	const isBlocked = hasRadwarePattern || hasRadwareHeader;
	return isBlocked;
};
