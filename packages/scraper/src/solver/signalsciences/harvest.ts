export type TSignalSciencesHarvestSeed = {
	telemetryScriptUrl?: string;
	agentToken?: string;
	sigsciCookie?: string;
};

export const extractSignalSciencesHarvestSeed = (
	htmlContent: string,
	cookies?: Record<string, string>,
): TSignalSciencesHarvestSeed => {
	const scriptMatch = htmlContent.match(
		/https:\/\/[^"'\s]+\.signalsciences\.net\/[^"'\s]+\.js/,
	);
	const script = scriptMatch ? scriptMatch[0] : undefined;
	const tokenMatch = htmlContent.match(
		/["']agentToken["']\s*:\s*["']([^"']+)["']/,
	);
	const token = tokenMatch ? tokenMatch[1] : undefined;
	const sigsci = cookies?.sigsci_session;

	return {
		telemetryScriptUrl: script,
		agentToken: token,
		sigsciCookie: sigsci,
	};
};
