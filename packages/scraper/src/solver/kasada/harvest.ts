export type TKasadaHarvestSeed = {
	scriptEndpoint?: string;
	fpEndpoint?: string;
	kpsdkCtCookie?: string;
	kpsdkCdCookie?: string;
};

export const extractKasadaHarvestSeed = (
	htmlContent: string,
	cookies?: Record<string, string>,
): TKasadaHarvestSeed => {
	const scriptRegex = /src=["'](\/149e9513-01fa-[a-f0-9-]+\/[^"']+)["']/i;
	const scriptMatch = htmlContent.match(scriptRegex);
	const script = scriptMatch ? scriptMatch[1] : undefined;

	let fp: string | undefined;
	const hasScript = !!script;
	if (hasScript) {
		fp = script.replace(/ips\.js.*$/, "fp");
	}

	const ct = cookies?.["kpsdk-ct"];
	const cd = cookies?.["kpsdk-cd"];

	return {
		scriptEndpoint: script,
		fpEndpoint: fp,
		kpsdkCtCookie: ct,
		kpsdkCdCookie: cd,
	};
};

export const synthesizeKasadaHeaders = (
	seed: TKasadaHarvestSeed,
	userAgent: string,
): Record<string, string> => {
	const now = Date.now().toString();
	return {
		"User-Agent": userAgent,
		"x-kpsdk-ct": seed.kpsdkCtCookie || now,
		"x-kpsdk-cd": seed.kpsdkCdCookie || now,
		"x-kpsdk-v": "j-1.3.4",
	};
};
