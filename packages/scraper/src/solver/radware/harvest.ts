export type TRadwareHarvestSeed = {
	rdkToken?: string;
	radwareEndpoint?: string;
	rdwCookie?: string;
};

export const extractRadwareHarvestSeed = (
	htmlContent: string,
	cookies?: Record<string, string>,
): TRadwareHarvestSeed => {
	const rdkMatch = htmlContent.match(/["']rdk["']\s*:\s*["']([^"']+)["']/);
	const rdk = rdkMatch ? rdkMatch[1] : undefined;
	const rdw = cookies?.rdw_sess || cookies?.X_Radware_Bot;

	return {
		rdkToken: rdk,
		radwareEndpoint: "/rdw_check",
		rdwCookie: rdw,
	};
};
