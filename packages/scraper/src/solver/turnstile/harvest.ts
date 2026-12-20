export type TTurnstileHarvestSeed = {
	sitekey?: string;
	cData?: string;
	pagedata?: string;
	action?: string;
	ray?: string;
	challengeEndpoint?: string;
};

export const extractTurnstileHarvestSeed = (
	htmlContent: string,
): TTurnstileHarvestSeed => {
	const sitekeyMatch = htmlContent.match(
		/(?:data-sitekey|sitekey)["']?\s*[:=]\s*["']([^"']+)["']/,
	);
	const challengeDataMatch = htmlContent.match(
		/(?:data-cdata|cdata)["']?\s*[:=]\s*["']([^"']+)["']/,
	);
	const pagedataMatch = htmlContent.match(
		/(?:data-pagedata|pagedata)["']?\s*[:=]\s*["']([^"']+)["']/,
	);
	const actionMatch = htmlContent.match(
		/(?:data-action|action)["']?\s*[:=]\s*["']([^"']+)["']/,
	);
	const rayMatch = htmlContent.match(/cRay:\s*['"]([^'"]+)['"]/);

	const sitekey = sitekeyMatch ? sitekeyMatch[1] : undefined;
	const challengeData = challengeDataMatch ? challengeDataMatch[1] : undefined;
	const pagedata = pagedataMatch ? pagedataMatch[1] : undefined;
	const action = actionMatch ? actionMatch[1] : undefined;
	const ray = rayMatch ? rayMatch[1] : undefined;

	return {
		sitekey: sitekey,
		cData: challengeData,
		pagedata: pagedata,
		action: action,
		ray: ray,
		challengeEndpoint: "https://challenges.cloudflare.com/turnstile/v0/api.js",
	};
};
