export type TAwsWafHarvestSeed = {
	tokenEndpoint: string;
	integrationUrl?: string;
	existingToken?: string;
};

export const extractAwsWafHarvestSeed = (
	htmlContent: string,
	cookies?: Record<string, string>,
): TAwsWafHarvestSeed => {
	const scriptMatch = htmlContent.match(
		/https:\/\/[^"'\s]+\.awswaf\.com\/[^"'\s]+\/token\.js/,
	);
	const script = scriptMatch ? scriptMatch[0] : undefined;
	const existingToken = cookies?.["aws-waf-token"];

	return {
		tokenEndpoint: "https://token.awswaf.com/token",
		integrationUrl: script,
		existingToken: existingToken,
	};
};
