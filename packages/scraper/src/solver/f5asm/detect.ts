import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const F5ASM_PATTERNS = [
	/TS[a-f0-9]{8}/i,
	/f5_cspm/i,
	/the requested url was rejected/i,
	/support id:/i,
	/big-ip asm/i,
];

export const detectF5asmBlocked = (context: TDetectionContext): boolean => {
	const f5PrefixHeader = context.normalizedHeaders["x-f5-"];
	const hasF5PrefixHeader = !!f5PrefixHeader;
	const webApplicationInfoHeader = context.normalizedHeaders["x-wa-info"];
	const hasWebApplicationInfoHeader = !!webApplicationInfoHeader;
	const hasF5asmHeader = hasF5PrefixHeader || hasWebApplicationInfoHeader;
	const hasF5asmPattern = matchAnyPattern(F5ASM_PATTERNS, context.html);
	const isBlocked = hasF5asmPattern || hasF5asmHeader;
	return isBlocked;
};
