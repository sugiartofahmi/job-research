import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const ARKOSE_PATTERNS = [
	/client-api\.arkoselabs\.com/i,
	/arkoselabs/i,
	/funcaptcha/i,
	/fc-iframe-wrap/i,
	/fc\/api\.js/i,
	/arkoseToken/i,
];

export const detectArkoseBlocked = (context: TDetectionContext): boolean => {
	const arkosePrefixHeader = context.normalizedHeaders["x-arkose-"];
	const funcaptchaHeader = context.normalizedHeaders["x-funcaptcha"];
	const hasArkosePrefixHeader = !!arkosePrefixHeader;
	const hasFuncaptchaHeader = !!funcaptchaHeader;
	const hasArkoseHeader = hasArkosePrefixHeader || hasFuncaptchaHeader;
	const hasArkosePattern = matchAnyPattern(ARKOSE_PATTERNS, context.html);
	return hasArkosePattern || hasArkoseHeader;
};

export const detectArkoseActive = (context: TDetectionContext): boolean => {
	const hasIframeWrapId = context.html.includes('id="fc-iframe-wrap"');
	const hasIframeWrapClass = context.html.includes('class="fc-iframe-wrap"');
	return hasIframeWrapId || hasIframeWrapClass;
};
