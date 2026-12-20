export type TGeetestHarvestSeed = {
	gt?: string;
	challenge?: string;
	apiServer?: string;
	version: "v3" | "v4";
};

export const extractGeetestHarvestSeed = (
	htmlContent: string,
): TGeetestHarvestSeed => {
	const gtMatch = htmlContent.match(/["']gt["']\s*:\s*["']([a-f0-9]{32})["']/i);
	const challengeMatch = htmlContent.match(
		/["']challenge["']\s*:\s*["']([a-f0-9]{32})["']/i,
	);
	const captchaIdMatch = htmlContent.match(
		/["']captcha_id["']\s*:\s*["']([a-f0-9]{32})["']/i,
	);

	const gt = gtMatch ? gtMatch[1] : undefined;
	const challenge = challengeMatch ? challengeMatch[1] : undefined;
	const captchaId = captchaIdMatch ? captchaIdMatch[1] : undefined;

	const isV4 = Boolean(captchaId && !gt);
	const version = isV4 ? "v4" : "v3";
	const effectiveGt = isV4 ? captchaId : gt;

	return {
		gt: effectiveGt,
		challenge: challenge,
		apiServer: "api.geetest.com",
		version: version,
	};
};
