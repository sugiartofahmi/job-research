import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const PERIMETERX_PATTERNS = [
	/id="px-captcha"/i,
	/id="px-captcha-wrapper"/i,
	/id="px-block"/i,
	/class="px-modal"/i,
	/_pxAppId/i,
	/client\.perimeterx\.net/i,
	/px-cloud\.net/i,
	/_px3/i,
	/_pxvid/i,
	/collector-[a-z0-9]+\.perimeterx\.net/i,
];

export const detectPerimeterxBlocked = (
	context: TDetectionContext,
): boolean => {
	const perimeterxHeader = context.normalizedHeaders["x-px"];
	const hasPerimeterxHeader = !!perimeterxHeader;
	const hasPerimeterxPattern = matchAnyPattern(
		PERIMETERX_PATTERNS,
		context.html,
	);
	return hasPerimeterxPattern || hasPerimeterxHeader;
};

export const detectPerimeterxActive = (context: TDetectionContext): boolean => {
	const hasCaptchaId = context.html.includes('id="px-captcha"');
	const hasCaptchaWrapperId = context.html.includes('id="px-captcha-wrapper"');
	const hasBlockId = context.html.includes('id="px-block"');
	const hasModalClass = context.html.includes('class="px-modal"');
	return hasCaptchaId || hasCaptchaWrapperId || hasBlockId || hasModalClass;
};
