import { hashToRangeInt } from "../seed-hash.ts";

export type TAkamaiHarvestSeed = {
	telemetryVersion: string;
	sensorEndpoint: string;
	currentAbckCookie?: string;
	bmSzCookie?: string;
};

export type TAkamaiHarvestResult = {
	success: boolean;
	sensorData: string;
	targetEndpoint: string;
	headers: Record<string, string>;
};

export const extractAkamaiHarvestSeed = (
	cookies: Record<string, string>,
	hostname: string,
): TAkamaiHarvestSeed => {
	const abck = cookies._abck;
	const bmSz = cookies.bm_sz;
	const endpoint = `https://${hostname}/_bm/_data`;

	return {
		telemetryVersion: "1.75",
		sensorEndpoint: endpoint,
		currentAbckCookie: abck,
		bmSzCookie: bmSz,
	};
};

export const synthesizeAkamaiSensorPacket = (
	seed: TAkamaiHarvestSeed,
	screenResolution = "1920,1080,1080,1920",
): string => {
	const version = seed.telemetryVersion;
	const timestamp = Date.now();
	const abckSeed = seed.currentAbckCookie || "";
	const bmSzSeed = seed.bmSzCookie || "";
	const digestInput = `${version}|${seed.sensorEndpoint}|${abckSeed}|${bmSzSeed}|${screenResolution}`;
	const sensorVariance = hashToRangeInt(digestInput, 10, 50);

	const componentsList = [
		version,
		"-100",
		"100",
		"1",
		screenResolution,
		"24,24,1",
		timestamp.toString(),
		sensorVariance.toString(),
		"1,0,0,0",
		"0,0,0,0",
		"0,0,0,0",
		"2,1,0,0",
	];

	const delimitedSensorData = componentsList.join("-1,2,-3,4,");
	return delimitedSensorData;
};
