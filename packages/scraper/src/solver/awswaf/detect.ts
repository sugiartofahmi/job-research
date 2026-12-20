import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const AWSWAF_PATTERNS = [
	/x-amzn-waf-action/i,
	/awswaf/i,
	/aws-waf-token/i,
	/id="amzn-captcha/i,
	/amzn-captcha/i,
	/challenge\.js/i,
];

export const detectAwsWafBlocked = (context: TDetectionContext): boolean => {
	const wafActionHeader = context.normalizedHeaders["x-amzn-waf-action"];
	const errorTypeHeader = context.normalizedHeaders["x-amzn-errortype"];
	const hasWafActionHeader = !!wafActionHeader;
	const hasErrorTypeHeader = !!errorTypeHeader;
	const hasAwsWafHeader = hasWafActionHeader || hasErrorTypeHeader;
	const hasAwsWafPattern = matchAnyPattern(AWSWAF_PATTERNS, context.html);
	return hasAwsWafPattern || hasAwsWafHeader;
};

export const detectAwsWafActive = (context: TDetectionContext): boolean => {
	const hasCaptchaId = context.html.includes('id="amzn-captcha');
	const hasVerifyButton = context.html.includes("amzn-captcha-verify-button");
	const hasWafActionMarker = context.html.includes("x-amzn-waf-action");
	return hasCaptchaId || hasVerifyButton || hasWafActionMarker;
};
