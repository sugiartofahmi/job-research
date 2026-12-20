export type TF5asmHarvestSeed = {
	tsCookiePrefix?: string;
	asmHeader?: string;
	currentCookie?: string;
};

export const extractF5asmHarvestSeed = (
	cookies?: Record<string, string>,
): TF5asmHarvestSeed => {
	let ts: string | undefined;
	const hasCookies = !!cookies;
	if (hasCookies) {
		const cookieKeys = Object.keys(cookies);
		for (const key of cookieKeys) {
			const isTsKey = key.startsWith("TS");
			if (isTsKey) {
				ts = cookies[key];
				break;
			}
		}
	}

	return {
		tsCookiePrefix: "TS",
		asmHeader: "X-F5-ASM",
		currentCookie: ts,
	};
};
