export type TBdturingHarvestSeed = {
	aid?: string;
	verifyTicket?: string;
	fp?: string;
	msToken?: string;
};

export const extractBdturingHarvestSeed = (
	htmlContent: string,
	cookies?: Record<string, string>,
): TBdturingHarvestSeed => {
	const aidMatch = htmlContent.match(/["']aid["']\s*:\s*["']?([0-9]+)["']?/);
	const ticketMatch = htmlContent.match(
		/["']verify_ticket["']\s*:\s*["']([^"']+)["']/,
	);
	const fpMatch = htmlContent.match(/["']fp["']\s*:\s*["']([^"']+)["']/);

	const aid = aidMatch ? aidMatch[1] : undefined;
	const ticket = ticketMatch ? ticketMatch[1] : undefined;
	const fp = fpMatch ? fpMatch[1] : cookies?.s_v_web_id;
	const msToken = cookies?.msToken;

	return {
		aid: aid,
		verifyTicket: ticket,
		fp: fp,
		msToken: msToken,
	};
};
