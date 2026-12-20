export type TCaptchaHarvestSeed = {
	captchaType:
		| "recaptcha"
		| "hcaptcha"
		| "turnstile"
		| "geetest"
		| "arkose"
		| "bdturing"
		| "image"
		| "unknown";
	sitekey?: string;
	formAction?: string;
	imageUrl?: string;
};

export const extractCaptchaHarvestSeed = (
	htmlContent: string,
): TCaptchaHarvestSeed => {
	const lowerHtml = htmlContent.toLowerCase();
	const hasGRecaptchaClass = lowerHtml.includes("g-recaptcha");
	const hasRecaptchaApi =
		lowerHtml.includes("recaptcha/api") ||
		lowerHtml.includes("recaptcha/api.js");
	const hasRecaptchaEnterprise = lowerHtml.includes("recaptcha/enterprise");
	const isRecaptcha =
		hasGRecaptchaClass || hasRecaptchaApi || hasRecaptchaEnterprise;

	const hasHcaptchaClass = lowerHtml.includes("h-captcha");
	const hasHcaptchaDomain = lowerHtml.includes("hcaptcha.com");
	const isHcaptcha = hasHcaptchaClass || hasHcaptchaDomain;

	const hasTurnstileClass = lowerHtml.includes("cf-turnstile");
	const hasTurnstileDomain = lowerHtml.includes(
		"challenges.cloudflare.com/turnstile",
	);
	const isTurnstile = hasTurnstileClass || hasTurnstileDomain;

	const hasGeetestHolder = lowerHtml.includes("geetest_holder");
	const hasGeetestRadar = lowerHtml.includes("geetest_radar");
	const hasGeetestScript = lowerHtml.includes("gt.js");
	const isGeetest = hasGeetestHolder || hasGeetestRadar || hasGeetestScript;

	const hasArkoseDomain = lowerHtml.includes("arkoselabs.com");
	const hasFcIframeWrap = lowerHtml.includes("fc-iframe-wrap");
	const isArkose = hasArkoseDomain || hasFcIframeWrap;

	const hasSecsdkCaptcha = lowerHtml.includes("secsdk-captcha");
	const hasVerifyCenter = lowerHtml.includes("verifycenter");
	const isBdturing = hasSecsdkCaptcha || hasVerifyCenter;

	const hasCaptchaBoxId = lowerHtml.includes('id="captcha-box"');
	const hasCaptchaBoxClass = lowerHtml.includes('class="captcha-box"');
	const isGenericBox = hasCaptchaBoxId || hasCaptchaBoxClass;

	let detectedType: TCaptchaHarvestSeed["captchaType"] = "unknown";
	if (isTurnstile) {
		detectedType = "turnstile";
	} else if (isHcaptcha) {
		detectedType = "hcaptcha";
	} else if (isRecaptcha) {
		detectedType = "recaptcha";
	} else if (isGeetest) {
		detectedType = "geetest";
	} else if (isArkose) {
		detectedType = "arkose";
	} else if (isBdturing) {
		detectedType = "bdturing";
	} else if (isGenericBox) {
		detectedType = "image";
	}

	const sitekeyMatch = htmlContent.match(
		/(?:data-sitekey|sitekey)["']?\s*[:=]\s*["']([^"']+)["']/,
	);
	const sitekey = sitekeyMatch ? sitekeyMatch[1] : undefined;

	const formMatch = htmlContent.match(/<form[^>]+action=["']([^"']+)["']/i);
	const formAction = formMatch ? formMatch[1] : undefined;

	return {
		captchaType: detectedType,
		sitekey: sitekey,
		formAction: formAction,
	};
};
