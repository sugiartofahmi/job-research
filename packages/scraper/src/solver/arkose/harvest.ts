export type TArkoseHarvestSeed = {
	publicKey?: string;
	surl?: string;
	dataBlob?: string;
	sessionToken?: string;
};

export const extractArkoseHarvestSeed = (
	htmlContent: string,
): TArkoseHarvestSeed => {
	const publicKeyMatch = htmlContent.match(
		/["']data-pkey["']\s*:\s*["']([a-f0-9-]{36})["']/i,
	);
	const publicKeyAlternateMatch = htmlContent.match(
		/pk\s*=\s*["']([A-F0-9-]{32,40})["']/i,
	);
	const dataBlobMatch = htmlContent.match(
		/["']data-blob["']\s*:\s*["']([^"']+)["']/i,
	);

	const publicKey = publicKeyMatch
		? publicKeyMatch[1]
		: publicKeyAlternateMatch
			? publicKeyAlternateMatch[1]
			: undefined;
	const dataBlob = dataBlobMatch ? dataBlobMatch[1] : undefined;

	return {
		publicKey: publicKey,
		surl: "https://client-api.arkoselabs.com",
		dataBlob: dataBlob,
	};
};
