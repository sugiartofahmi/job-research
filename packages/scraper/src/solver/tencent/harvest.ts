export type TTencentHarvestSeed = {
	appId?: string;
	ticket?: string;
	randstr?: string;
};

export const extractTencentHarvestSeed = (
	htmlContent: string,
): TTencentHarvestSeed => {
	const appIdMatch = htmlContent.match(
		/["']appId["']\s*:\s*["']?([0-9]{8,12})["']?/,
	);
	const appId = appIdMatch ? appIdMatch[1] : undefined;

	return {
		appId: appId,
	};
};
