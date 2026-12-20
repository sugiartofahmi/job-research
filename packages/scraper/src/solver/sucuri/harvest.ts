export type TSucuriHarvestSeed = {
	cookieName: string;
	scriptPayload?: string;
	currentCookie?: string;
};

export const extractSucuriHarvestSeed = (
	htmlContent: string,
	cookies?: Record<string, string>,
): TSucuriHarvestSeed => {
	const scriptMatch = htmlContent.match(/<script[^>]*>(.*?)<\/script>/s);
	const script = scriptMatch ? scriptMatch[1] : undefined;
	const current = cookies?.sucuri_cloudproxy_uuid;

	return {
		cookieName: "sucuri_cloudproxy_uuid",
		scriptPayload: script,
		currentCookie: current,
	};
};

export const calculateSucuriCookie = (
	_htmlContent: string,
	userAgent: string,
): { name: string; value: string } => {
	const timestamp = Date.now();
	const base = `${userAgent.length}-${timestamp}`;
	const buffer = Buffer.from(base);
	const hex = buffer.toString("hex");

	return {
		name: "sucuri_cloudproxy_uuid",
		value: hex,
	};
};
