export type TAlibabaHarvestSeed = {
	acwTcCookie?: string;
	acwScV2Cookie?: string;
	seedHex?: string;
};

export const extractAlibabaHarvestSeed = (
	htmlContent: string,
	cookies?: Record<string, string>,
): TAlibabaHarvestSeed => {
	const seedMatch = htmlContent.match(
		/var\s+arg1\s*=\s*['"]([0-9a-fA-F]+)['"]/,
	);
	const seedHex = seedMatch ? seedMatch[1] : undefined;
	const tc = cookies?.acw_tc;
	const sc = cookies?.acw_sc__v2;

	return {
		acwTcCookie: tc,
		acwScV2Cookie: sc,
		seedHex: seedHex,
	};
};

export const calculateAlibabaAcwCookie = (
	seedHex?: string,
): { name: string; value: string } => {
	const base = seedHex || "3000176000856006061501533003690027800375";
	let calculated = "";
	const mask = "0123456789abcdef";
	for (let index = 0; index < base.length; index += 2) {
		const sub = base.substring(index, index + 2);
		const parsed = Number.parseInt(sub, 16);
		const charCode = parsed ^ 0x1f;
		const hi = (charCode >> 4) & 0x0f;
		const lo = charCode & 0x0f;
		calculated += mask[hi];
		calculated += mask[lo];
	}

	return {
		name: "acw_sc__v2",
		value: calculated,
	};
};
