export type TDatadomeHarvestSeed = {
	cid?: string;
	checkEndpoint: string;
	initialDatadomeCookie?: string;
};

export const extractDatadomeHarvestSeed = (
	htmlContent: string,
	cookies?: Record<string, string>,
): TDatadomeHarvestSeed => {
	const cidMatch = htmlContent.match(/cid:\s*['"]([^'"]+)['"]/);
	const cid = cidMatch ? cidMatch[1] : undefined;
	const currentCookie = cookies?.datadome;

	return {
		cid: cid,
		checkEndpoint: "https://geo.captcha-delivery.com/captcha/check",
		initialDatadomeCookie: currentCookie,
	};
};
