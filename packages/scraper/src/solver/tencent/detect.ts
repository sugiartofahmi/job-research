import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const TENCENT_PATTERNS = [
	/turing\.captcha/i,
	/waterproof wall/i,
	/tencentyun/i,
	/TCaptcha\.js/i,
	/edgeone/i,
];

export const detectTencentBlocked = (context: TDetectionContext): boolean => {
	const edgeOneRequestIdHeader = context.normalizedHeaders["x-eo-request-id"];
	const hasEdgeOneRequestIdHeader = !!edgeOneRequestIdHeader;
	const turingPrefixHeader = context.normalizedHeaders["x-turing-"];
	const hasTuringPrefixHeader = !!turingPrefixHeader;
	const hasTencentHeader = hasEdgeOneRequestIdHeader || hasTuringPrefixHeader;
	const hasTencentPattern = matchAnyPattern(TENCENT_PATTERNS, context.html);
	const isBlocked = hasTencentPattern || hasTencentHeader;
	return isBlocked;
};
