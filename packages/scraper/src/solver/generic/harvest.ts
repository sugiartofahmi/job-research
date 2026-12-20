export type TGenericHarvestSeed = {
	redirectUrl?: string;
	refreshSeconds?: number;
	metaRefresh?: string;
};

export const extractGenericHarvestSeed = (
	htmlContent: string,
): TGenericHarvestSeed => {
	const refreshMatch = htmlContent.match(
		/<meta[^>]+http-equiv=["']refresh["'][^>]+content=["']([0-9]+);\s*url=([^"']+)["']/i,
	);
	const refreshSeconds = refreshMatch
		? Number.parseInt(refreshMatch[1], 10)
		: undefined;
	const redirectUrl = refreshMatch ? refreshMatch[2] : undefined;

	return {
		redirectUrl: redirectUrl,
		refreshSeconds: refreshSeconds,
	};
};
