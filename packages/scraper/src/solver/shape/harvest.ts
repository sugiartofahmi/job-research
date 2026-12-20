import { hashToRangeInt } from "../seed-hash.ts";

export type TShapeHarvestSeed = {
	telemetryUrl?: string;
	shapeHeader?: string;
	ts01Cookie?: string;
	appVersion?: string;
};

export const extractShapeHarvestSeed = (
	htmlContent: string,
	cookies?: Record<string, string>,
): TShapeHarvestSeed => {
	const scriptMatch = htmlContent.match(/src=["']([^"']*\/wt2\/[^"']*)["']/);
	const telemetryUrl = scriptMatch ? scriptMatch[1] : undefined;

	const ts01 = cookies?.TS01 || cookies?.TS012345;
	const shapeToken = cookies?.shape_token;

	return {
		telemetryUrl: telemetryUrl,
		shapeHeader: shapeToken,
		ts01Cookie: ts01,
		appVersion: "2.14.0",
	};
};

export const synthesizeShapeTelemetry = (
	seed: TShapeHarvestSeed,
	userAgent: string,
): Record<string, unknown> => {
	const timestamp = Date.now();
	const appVersion = seed.appVersion || "2.14.0";
	const telemetryUrl = seed.telemetryUrl || "";
	const shapeHeader = seed.shapeHeader || "";
	const ts01Cookie = seed.ts01Cookie || "";
	const digestInput = `${appVersion}|${telemetryUrl}|${shapeHeader}|${ts01Cookie}|${userAgent}`;
	const telemetrySeed = hashToRangeInt(digestInput, 100000, 900000);
	const payloadString = `${telemetrySeed}-${timestamp}-${userAgent.length}`;

	return {
		v: appVersion,
		s: payloadString,
		t: timestamp,
		m: {
			dx: 120,
			dy: 340,
			wheel: 0,
			keys: 0,
		},
		signals: {
			webdriver: false,
			headless: false,
			screen: "1920x1080",
		},
	};
};
