export type TCloudflareChallengeSeed = {
	cRay?: string;
	cHash?: string;
	cvId?: string;
	cZone?: string;
	cFPWv?: string;
	sitekey?: string;
	orchestrateUrl?: string;
	flowEndpoint?: string;
};

export type TCloudflareHarvestResult = {
	success: boolean;
	seed: TCloudflareChallengeSeed;
	flowPayload?: Record<string, unknown>;
	clearanceCookie?: {
		name: string;
		value: string;
		domain: string;
	};
};

export const extractCloudflareChallengeSeed = (
	htmlContent: string,
): TCloudflareChallengeSeed => {
	const challengeRayMatch = htmlContent.match(/cRay:\s*['"]([^'"]+)['"]/);
	const challengeHashMatch = htmlContent.match(/cHash:\s*['"]([^'"]+)['"]/);
	const challengeZoneMatch = htmlContent.match(/cZone:\s*['"]([^'"]+)['"]/);
	const challengeVersionIdMatch = htmlContent.match(/cvId:\s*['"]([^'"]+)['"]/);
	const challengeFpwvMatch = htmlContent.match(/cFPWv:\s*['"]([^'"]+)['"]/);
	const sitekeyMatch = htmlContent.match(/chlApiSitekey:\s*['"]([^'"]+)['"]/);

	const orchestrateScriptMatch = htmlContent.match(
		/src=["'](\/cdn-cgi\/challenge-platform\/[^"']*orchestrate[^"']*)["']/,
	);

	const challengeRay = challengeRayMatch ? challengeRayMatch[1] : undefined;
	const challengeHash = challengeHashMatch ? challengeHashMatch[1] : undefined;
	const challengeZone = challengeZoneMatch ? challengeZoneMatch[1] : undefined;
	const challengeVersionId = challengeVersionIdMatch
		? challengeVersionIdMatch[1]
		: undefined;
	const challengeFpwv = challengeFpwvMatch ? challengeFpwvMatch[1] : undefined;
	const sitekey = sitekeyMatch ? sitekeyMatch[1] : undefined;
	const orchestrateUrl = orchestrateScriptMatch
		? orchestrateScriptMatch[1]
		: undefined;

	let flowEndpoint: string | undefined;
	const hasOrchestrateUrl = !!orchestrateUrl;
	if (hasOrchestrateUrl) {
		flowEndpoint = orchestrateUrl.replace(/orchestrate\/.*$/, "flow/ov1");
	}

	return {
		cRay: challengeRay,
		cHash: challengeHash,
		cZone: challengeZone,
		cvId: challengeVersionId,
		cFPWv: challengeFpwv,
		sitekey: sitekey,
		orchestrateUrl: orchestrateUrl,
		flowEndpoint: flowEndpoint,
	};
};
