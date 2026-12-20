export type TPerimeterxHarvestSeed = {
	appId?: string;
	collectorEndpoint?: string;
	px3Cookie?: string;
	pxVidCookie?: string;
};

export const extractPerimeterxHarvestSeed = (
	htmlContent: string,
	cookies?: Record<string, string>,
): TPerimeterxHarvestSeed => {
	const appIdMatch = htmlContent.match(/["'](PX[a-zA-Z0-9]{8,10})["']/);
	const appId = appIdMatch ? appIdMatch[1] : undefined;

	let collector: string | undefined;
	const hasAppId = !!appId;
	if (hasAppId) {
		const lowerAppId = appId.toLowerCase();
		collector = `https://collector-${lowerAppId}.perimeterx.net/api/v2/collector`;
	}

	const perimeterxToken = cookies?._px3;
	const perimeterxVisitorId = cookies?._pxvid;

	return {
		appId: appId,
		collectorEndpoint: collector,
		px3Cookie: perimeterxToken,
		pxVidCookie: perimeterxVisitorId,
	};
};
