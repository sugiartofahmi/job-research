import crypto from "node:crypto";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type {
	IFingerprintRotator,
	TFingerprintProfile,
} from "../domain/index.ts";
import { FingerprintGenerator } from "fingerprint-generator";

export type TBrowserforgeOptions = {
	operatingSystems?: ("windows" | "macos" | "linux")[];
	browsers?: ("firefox" | "chrome" | "safari" | "edge")[];
	devices?: ("desktop" | "mobile")[];
	locales?: string[];
	minWidth?: number;
	maxWidth?: number;
	minHeight?: number;
	maxHeight?: number;
};

export const resolveHostTimezoneId = (): string => {
	try {
		const dateTimeFormat = Intl.DateTimeFormat();
		const resolvedOptions = dateTimeFormat.resolvedOptions();
		const timeZoneValue = resolvedOptions.timeZone;
		const hasTimeZone = !!timeZoneValue;
		if (hasTimeZone) {
			return timeZoneValue;
		}
		return "UTC";
	} catch {
		return "UTC";
	}
};

export const DEFAULT_FINGERPRINT_PROFILES: TFingerprintProfile[] = [
	{
		os: "windows",
		userAgent:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:158.0) Gecko/20100101 Firefox/158.0",
		viewport: {
			width: 1920,
			height: 1080,
		},
		deviceScaleFactor: 1,
		hardwareConcurrency: 8,
		deviceMemory: 16,
		locale: "en-US",
		timezoneId: resolveHostTimezoneId(),
		webglVendor: "Google Inc. (NVIDIA)",
		webglRenderer:
			"ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)",
	},
	{
		os: "macos",
		userAgent:
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:158.0) Gecko/20100101 Firefox/158.0",
		viewport: {
			width: 1440,
			height: 900,
		},
		deviceScaleFactor: 2,
		hardwareConcurrency: 8,
		deviceMemory: 16,
		locale: "en-US",
		timezoneId: resolveHostTimezoneId(),
		webglVendor: "Apple Inc.",
		webglRenderer: "Apple M2",
	},
	{
		os: "windows",
		userAgent:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:158.0) Gecko/20100101 Firefox/158.0",
		viewport: {
			width: 1536,
			height: 864,
		},
		deviceScaleFactor: 1.25,
		hardwareConcurrency: 12,
		deviceMemory: 16,
		locale: "en-US",
		timezoneId: resolveHostTimezoneId(),
		webglVendor: "Google Inc. (Intel)",
		webglRenderer:
			"ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)",
	},
	{
		os: "macos",
		userAgent:
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:158.0) Gecko/20100101 Firefox/158.0",
		viewport: {
			width: 1728,
			height: 1117,
		},
		deviceScaleFactor: 2,
		hardwareConcurrency: 12,
		deviceMemory: 24,
		locale: "en-US",
		timezoneId: resolveHostTimezoneId(),
		webglVendor: "Apple Inc.",
		webglRenderer: "Apple M3 Pro",
	},
	{
		os: "linux",
		userAgent:
			"Mozilla/5.0 (X11; Linux x86_64; rv:158.0) Gecko/20100101 Firefox/158.0",
		viewport: {
			width: 1920,
			height: 1080,
		},
		deviceScaleFactor: 1,
		hardwareConcurrency: 16,
		deviceMemory: 32,
		locale: "en-US",
		timezoneId: resolveHostTimezoneId(),
		webglVendor: "Mesa",
		webglRenderer: "AMD Radeon RX 6700 XT (radeonsi, navi22, LLVM 17.0.6)",
	},
];

type TBrowserforgeFingerprint = ReturnType<
	FingerprintGenerator["getFingerprint"]
>["fingerprint"];
type TGeneratorSettings = Partial<
	NonNullable<ConstructorParameters<typeof FingerprintGenerator>[0]>
>;

export const generateRawBrowserforgeFingerprint = (
	options?: TBrowserforgeOptions,
): TBrowserforgeFingerprint => {
	const generatorSettings: TGeneratorSettings = {};
	const chosenBrowsers = options?.browsers || ["firefox"];
	generatorSettings.browsers = chosenBrowsers;

	const chosenOperatingSystems = options?.operatingSystems || [
		"windows",
		"macos",
		"linux",
	];
	generatorSettings.operatingSystems = chosenOperatingSystems;

	const chosenDevices = options?.devices || ["desktop"];
	generatorSettings.devices = chosenDevices;

	const chosenLocales = options?.locales;
	const hasChosenLocales = !!chosenLocales;
	if (hasChosenLocales) {
		generatorSettings.locales = chosenLocales;
	}

	const hasMinWidth = !!options?.minWidth;
	const hasMaxWidth = !!options?.maxWidth;
	const hasMinHeight = !!options?.minHeight;
	const hasMaxHeight = !!options?.maxHeight;
	const hasScreenConstraint =
		hasMinWidth || hasMaxWidth || hasMinHeight || hasMaxHeight;
	if (hasScreenConstraint) {
		generatorSettings.screen = {
			minWidth: options?.minWidth,
			maxWidth: options?.maxWidth,
			minHeight: options?.minHeight,
			maxHeight: options?.maxHeight,
		};
	}

	const generator = new FingerprintGenerator(generatorSettings);
	const generatedBundle = generator.getFingerprint();
	const extractedFingerprint = generatedBundle.fingerprint;
	return extractedFingerprint;
};

export const generateBrowserforgeProfile = (
	options?: TBrowserforgeOptions,
): TFingerprintProfile => {
	const rawFingerprint = generateRawBrowserforgeFingerprint(options);
	const navigatorData = rawFingerprint.navigator;
	const screenData = rawFingerprint.screen;
	const videoCardData = rawFingerprint.videoCard || {};

	const userAgentString = navigatorData.userAgent;
	const userAgentLower = userAgentString.toLowerCase();

	let operatingSystemType: "windows" | "macos" | "linux" = "windows";
	const isMacintosh =
		userAgentLower.includes("macintosh") || userAgentLower.includes("mac os");
	const isLinux =
		userAgentLower.includes("linux") || userAgentLower.includes("x11");
	if (isMacintosh) {
		operatingSystemType = "macos";
	} else if (isLinux) {
		operatingSystemType = "linux";
	}

	const widthValue = screenData.width || 1920;
	const heightValue = screenData.height || 1080;
	const scaleFactorValue = screenData.devicePixelRatio || 1;
	const concurrencyValue = navigatorData.hardwareConcurrency || 8;
	const memoryValue = navigatorData.deviceMemory || 16;
	const localeValue = navigatorData.language || "en-US";
	const detectedTimezoneId = resolveHostTimezoneId();

	const vendorString = videoCardData.vendor || "Google Inc. (NVIDIA)";
	const rendererString =
		videoCardData.renderer ||
		"ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)";

	return {
		os: operatingSystemType,
		userAgent: userAgentString,
		viewport: {
			width: widthValue,
			height: heightValue,
		},
		deviceScaleFactor: scaleFactorValue,
		hardwareConcurrency: concurrencyValue,
		deviceMemory: memoryValue,
		locale: localeValue,
		timezoneId: detectedTimezoneId,
		webglVendor: vendorString,
		webglRenderer: rendererString,
	};
};

export const resolveFingerprintStorePath = (customPath?: string): string => {
	const hasCustomPath = !!customPath;
	if (hasCustomPath) {
		const resolvedCustom = path.resolve(customPath);
		return resolvedCustom;
	}
	const userHome = os.homedir();
	const defaultDirectory = path.join(userHome, ".scraper");
	const defaultFilePath = path.join(defaultDirectory, "fingerprints.json");
	return defaultFilePath;
};

export const loadCustomFingerprintProfiles = async (
	customPath?: string,
): Promise<TFingerprintProfile[]> => {
	const targetPath = resolveFingerprintStorePath(customPath);
	const hasFingerprintFile = fsSync.existsSync(targetPath);
	if (!hasFingerprintFile) {
		return [];
	}
	const fileContent = await fs.readFile(targetPath, "utf-8");
	const parsedData = JSON.parse(fileContent);
	const isArray = Array.isArray(parsedData);
	if (isArray) {
		return parsedData as TFingerprintProfile[];
	}
	return [];
};

export const saveCustomFingerprintProfile = async (
	profile: TFingerprintProfile,
	customPath?: string,
): Promise<string> => {
	const targetPath = resolveFingerprintStorePath(customPath);
	const targetDirectory = path.dirname(targetPath);
	await fs.mkdir(targetDirectory, { recursive: true });

	const existingProfiles = await loadCustomFingerprintProfiles(customPath);
	existingProfiles.push(profile);

	const serializedData = JSON.stringify(existingProfiles, null, 2);
	await fs.writeFile(targetPath, serializedData, "utf-8");
	return targetPath;
};

export const selectDeterministicFingerprint = (
	seed: string,
	customProfiles?: TFingerprintProfile[],
): TFingerprintProfile => {
	const profiles = customProfiles || DEFAULT_FINGERPRINT_PROFILES;
	const hasher = crypto.createHash("sha256");
	hasher.update(seed);
	const hexDigest = hasher.digest("hex");
	const hexPrefix = hexDigest.substring(0, 8);
	const numericHash = Number.parseInt(hexPrefix, 16);
	const profileIndex = numericHash % profiles.length;
	const selectedProfile = profiles[profileIndex];
	return selectedProfile;
};

export const createFingerprintRotator = (
	customProfiles?: TFingerprintProfile[],
): IFingerprintRotator => {
	const profiles = customProfiles || DEFAULT_FINGERPRINT_PROFILES;
	let currentIndex = 0;

	const next = (): TFingerprintProfile => {
		const profile = profiles[currentIndex];
		const nextIndex = currentIndex + 1;
		currentIndex = nextIndex % profiles.length;
		return profile;
	};

	return {
		next: next,
	};
};
