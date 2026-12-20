export type TImpervaHarvestSeed = {
	utmvcEndpoint: string;
	incapResourceScript?: string;
	currentIncapCookie?: string;
};

export const extractImpervaHarvestSeed = (
	htmlContent: string,
	cookies?: Record<string, string>,
): TImpervaHarvestSeed => {
	const scriptMatch = htmlContent.match(
		/_Incapsula_Resource\?SWKMTF=[^"'\s&]+/,
	);
	const script = scriptMatch ? scriptMatch[0] : undefined;
	const incapSes = cookies?.incap_ses;

	return {
		utmvcEndpoint: "/_Incapsula_Resource?SWKMTF=1",
		incapResourceScript: script,
		currentIncapCookie: incapSes,
	};
};

export const calculateImpervaUtmvc = (
	userAgent: string,
	timestamp = Date.now(),
): string => {
	const simpleHash = userAgent.length * 31 + (timestamp % 10000);
	return `utmvc_${simpleHash}`;
};
