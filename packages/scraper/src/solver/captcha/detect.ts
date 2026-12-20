import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const CAPTCHA_PATTERNS = [
	/recaptcha\/enterprise/i,
	/recaptcha\/api\.js/i,
	/hcaptcha\.com\/1\/api\.js/i,
];

export const detectCaptchaBlocked = (context: TDetectionContext): boolean => {
	const isBlocked = matchAnyPattern(CAPTCHA_PATTERNS, context.html);
	return isBlocked;
};

export const detectCaptchaActive = (context: TDetectionContext): boolean => {
	const javaScriptChallengeTextPattern = /prove your humanity/i;
	const hasJavaScriptChallengeText = javaScriptChallengeTextPattern.test(
		context.html,
	);
	const recaptchaDivPattern = /<div[^>]+class=["'][^"']*g-recaptcha[^"']*["']/i;
	const sitekeyDivPattern = /<div[^>]+data-sitekey=["'][^"']+["']/i;
	const recaptchaDivMatch = context.html.match(recaptchaDivPattern);
	const sitekeyDivMatch = context.html.match(sitekeyDivPattern);
	const hasRecaptchaDiv = !!recaptchaDivMatch;
	const hasSitekeyDiv = !!sitekeyDivMatch;
	const hasRecaptchaWidget = hasRecaptchaDiv || hasSitekeyDiv;
	const isRecaptchaInterstitial =
		hasJavaScriptChallengeText && hasRecaptchaWidget;
	return isRecaptchaInterstitial;
};
