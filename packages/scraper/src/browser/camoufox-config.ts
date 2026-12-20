import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { TCamoufoxFeatureOptions } from "../domain/index.ts";
import {
	fromBrowserforge,
	generateFingerprint,
} from "camoufox-js/dist/fingerprints.js";
import { handleLocales } from "camoufox-js/dist/locale.js";
import FONTS from "camoufox-js/dist/mappings/fonts.config.js";
import { sampleWebGL } from "camoufox-js/dist/webgl/sample.js";

export type TCamoufoxLaunchConfig = {
	executablePath: string;
	args: string[];
	env: Record<string, string>;
	firefoxUserPrefs: Record<string, string | number | boolean>;
	headless: boolean;
	proxy?: {
		server: string;
		username?: string;
		password?: string;
		bypass?: string;
	};
};

export type TBuildCamoufoxConfigOptions = {
	executablePath: string;
	headless?: boolean;
	locale?: string | string[];
	timezoneId?: string;
	humanize?:
		| boolean
		| number
		| { maxTime?: number; minTime?: number; showCursor?: boolean };
	blockImages?: boolean;
	blockWebRTC?: boolean;
	blockWebGL?: boolean;
	disableCoop?: boolean;
	enableCache?: boolean;
	memorySaver?: boolean;
	allowMainWorld?: boolean;
	disableWorldIsolation?: boolean;
	customFontsOnly?: boolean;
	fonts?: string[];
	geolocation?: {
		latitude: number;
		longitude: number;
		accuracy?: number;
	};
	geoip?: boolean | string;
	webrtc?: {
		ipv4?: string;
		ipv6?: string;
		localIpv4?: string;
		localIpv6?: string;
	};
	audioSpoofing?:
		| boolean
		| {
				seed?: number;
				sampleRate?: number;
				outputLatency?: number;
				maxChannelCount?: number;
		  };
	canvasSpoofing?:
		| boolean
		| {
				seed?: number;
				aaOffset?: number;
				aaCapOffset?: boolean;
		  };
	battery?: {
		charging?: boolean;
		chargingTime?: number;
		dischargingTime?: number;
		level?: number;
	};
	mediaDevices?: {
		enabled?: boolean;
		micros?: number;
		webcams?: number;
		speakers?: number;
	};
	speechVoices?: {
		enabled?: boolean;
		fakeCompletion?: boolean;
	};
	pdfViewerEnabled?: boolean;
	webglVendor?: string;
	webglRenderer?: string;
	windowHistoryLength?: number;
	addons?: string[];
	excludeAddons?: string[];
	mediaSpoofCodecs?: boolean;
	allowAddonNewtab?: boolean;
	disableTheming?: boolean;
	virtualDisplay?: boolean | string;
	showCursor?: boolean;
	certificates?: string[];
	customFingerprint?: unknown;
	os?: "windows" | "macos" | "linux";
	proxy?:
		| string
		| {
				server: string;
				username?: string;
				password?: string;
				bypass?: string;
		  };
	firefoxUserPrefs?: Record<string, string | number | boolean>;
	args?: string[];
	env?: Record<string, string>;
	fingerprintSeed?: string;
	disableIPv6?: boolean;
	dnsOverHttpsUri?: string | false;
	camoufoxOptions?: TCamoufoxFeatureOptions;
};

export const createSeededRandom = (seed: string): (() => number) => {
	const hasher = crypto.createHash("sha256");
	hasher.update(seed);
	const digest = hasher.digest();
	let state = digest.readUInt32BE(0);

	return (): number => {
		state = (state + 0x6d2b79f5) | 0;
		const shiftedFirst = state ^ (state >>> 15);
		const multiplierFirst = state | 1;
		let mixed = Math.imul(shiftedFirst, multiplierFirst);
		const shiftedSecond = mixed ^ (mixed >>> 7);
		const multiplierSecond = mixed | 61;
		const secondProduct = Math.imul(shiftedSecond, multiplierSecond);
		const adjusted = mixed + secondProduct;
		mixed = mixed ^ adjusted;
		const shiftedFinal = mixed ^ (mixed >>> 14);
		const unsignedValue = shiftedFinal >>> 0;
		const normalizedFloat = unsignedValue / 4294967296;
		return normalizedFloat;
	};
};

const isBrowserforgeFingerprint = (
	value: unknown,
): value is Parameters<typeof fromBrowserforge>[0] => {
	return typeof value === "object" && value !== null && "navigator" in value;
};

const resolveCamoufoxFirefoxMajorVersion = (executablePath: string): string => {
	const versionMatch = executablePath.match(/(\d+)\.\d+\.\d+/);
	const matchedMajor = versionMatch?.[1];
	const hasMatchedMajor = !!matchedMajor;
	if (hasMatchedMajor) {
		return matchedMajor;
	}
	return "135";
};

export const buildCamoufoxLaunchConfig = async (
	options: TBuildCamoufoxConfigOptions,
): Promise<TCamoufoxLaunchConfig> => {
	const customOperatingSystem = options.os;
	const currentPlatform = os.platform();
	const isMacintosh = customOperatingSystem
		? customOperatingSystem === "macos"
		: currentPlatform === "darwin";
	const isWindows = customOperatingSystem
		? customOperatingSystem === "windows"
		: currentPlatform === "win32";
	let targetOperatingSystem: "win" | "mac" | "lin" = "win";
	if (isMacintosh) {
		targetOperatingSystem = "mac";
	} else if (isWindows) {
		targetOperatingSystem = "win";
	} else {
		targetOperatingSystem = "lin";
	}

	let fingerprintOperatingSystem: "linux" | "macos" | "windows" = "windows";
	if (isMacintosh) {
		fingerprintOperatingSystem = "macos";
	} else if (isWindows) {
		fingerprintOperatingSystem = "windows";
	} else {
		fingerprintOperatingSystem = "linux";
	}
	const fingerprintOptions = {
		operatingSystems: [fingerprintOperatingSystem],
	};
	const customFingerprint = options.customFingerprint;
	const activeFingerprint = isBrowserforgeFingerprint(customFingerprint)
		? customFingerprint
		: generateFingerprint(undefined, fingerprintOptions);
	const firefoxMajorVersion = resolveCamoufoxFirefoxMajorVersion(
		options.executablePath,
	);
	const camoufoxProperties = fromBrowserforge(
		activeFingerprint,
		firefoxMajorVersion,
	);

	const extraOptions = options.camoufoxOptions;
	const blockWebglSetting =
		options.blockWebGL ?? extraOptions?.blockWebGL ?? false;
	const isWebglBlocked = !!blockWebglSetting;
	const customVendor = options.webglVendor || extraOptions?.webglVendor;
	const customRenderer = options.webglRenderer || extraOptions?.webglRenderer;
	const hasCustomVendor = !!customVendor;
	const hasCustomRenderer = !!customRenderer;
	const hasCustomWebgl = hasCustomVendor && hasCustomRenderer;

	let webglConfiguration: Record<string, unknown> = {};
	let webGl2Enabled = true;

	if (!isWebglBlocked) {
		try {
			let rawWebglSample: Record<string, unknown>;
			if (hasCustomWebgl) {
				try {
					const sampledCustom = await sampleWebGL(
						targetOperatingSystem,
						customVendor,
						customRenderer,
					);
					rawWebglSample = sampledCustom as unknown as Record<string, unknown>;
				} catch {
					const sampledFallback = await sampleWebGL(targetOperatingSystem);
					rawWebglSample = sampledFallback as unknown as Record<
						string,
						unknown
					>;
				}
			} else {
				const sampledDefault = await sampleWebGL(targetOperatingSystem);
				rawWebglSample = sampledDefault as unknown as Record<string, unknown>;
			}
			const { webGl2Enabled: sampledWebgl2, ...extractedWebgl } =
				rawWebglSample;
			webGl2Enabled = typeof sampledWebgl2 === "boolean" ? sampledWebgl2 : true;
			webglConfiguration = extractedWebgl;
		} catch {
			webGl2Enabled = true;
		}
	}

	const activeLocale = options.locale || extraOptions?.locale;
	const isActiveLocaleArray = Array.isArray(activeLocale);
	const hasActiveLocale = !!activeLocale;
	let localeSeedPart = "default";
	if (isActiveLocaleArray) {
		localeSeedPart = activeLocale.join(",");
	} else if (hasActiveLocale) {
		localeSeedPart = activeLocale;
	}

	const activeTimezoneId = options.timezoneId || extraOptions?.timezoneId;
	const hasActiveTimezoneId = !!activeTimezoneId;
	const timezoneSeedPart = hasActiveTimezoneId ? activeTimezoneId : "default";

	const providedSeed = options.fingerprintSeed;
	const hasProvidedSeed = !!providedSeed;
	const effectiveSeed = hasProvidedSeed
		? providedSeed
		: `${targetOperatingSystem}|${localeSeedPart}|${timezoneSeedPart}|${firefoxMajorVersion}`;
	const nextRandom = createSeededRandom(effectiveSeed);

	const randomAudio = nextRandom();
	const defaultAudioSeed = Math.floor(randomAudio * 4294967295) + 1;
	const randomCanvas = nextRandom();
	const defaultCanvasSeed = Math.floor(randomCanvas * 4294967295) + 1;
	const randomSpacing = nextRandom();
	const fontSpacingSeed = Math.floor(randomSpacing * 4294967295) + 1;
	const randomHistory = nextRandom();
	const defaultHistoryLength = Math.floor(randomHistory * 5) + 1;
	const randomOffset = nextRandom();
	const offsetProduct = randomOffset * 101;
	const defaultAntiAliasingOffset = Math.floor(offsetProduct) - 50;

	const fontMapping = FONTS as Record<string, string[]>;
	const defaultFontsList =
		fontMapping[targetOperatingSystem] || fontMapping.lin;
	const activeFontsList =
		options.fonts || extraOptions?.fonts || defaultFontsList;

	const specifiedHistoryLength =
		options.windowHistoryLength ?? extraOptions?.windowHistoryLength;
	const finalHistoryLength = specifiedHistoryLength ?? defaultHistoryLength;

	const configMap: Record<string, unknown> = {
		...camoufoxProperties,
		...webglConfiguration,
		"navigator.doNotTrack": null,
		"navigator.globalPrivacyControl": false,
		"fonts:spacing_seed": fontSpacingSeed,
		"window.history.length": finalHistoryLength,
		fonts: activeFontsList,
	};

	const audioSpoofingSetting =
		options.audioSpoofing ?? extraOptions?.audioSpoofing ?? true;
	const isAudioSpoofingDisabled = audioSpoofingSetting === false;
	if (!isAudioSpoofingDisabled) {
		const isAudioConfigObject = typeof audioSpoofingSetting === "object";
		if (isAudioConfigObject) {
			const audioDetails = audioSpoofingSetting as {
				seed?: number;
				sampleRate?: number;
				outputLatency?: number;
				maxChannelCount?: number;
			};
			configMap["audio:seed"] = audioDetails.seed ?? defaultAudioSeed;
			const sampleRateValue = audioDetails.sampleRate;
			const isSampleRateNumber = typeof sampleRateValue === "number";
			if (isSampleRateNumber) {
				configMap["AudioContext:sampleRate"] = sampleRateValue;
			}
			const outputLatencyValue = audioDetails.outputLatency;
			const isOutputLatencyNumber = typeof outputLatencyValue === "number";
			if (isOutputLatencyNumber) {
				configMap["AudioContext:outputLatency"] = outputLatencyValue;
			}
			const maxChannelCountValue = audioDetails.maxChannelCount;
			const isMaxChannelCountNumber = typeof maxChannelCountValue === "number";
			if (isMaxChannelCountNumber) {
				configMap["AudioContext:maxChannelCount"] = maxChannelCountValue;
			}
		} else {
			configMap["audio:seed"] = defaultAudioSeed;
		}
	}

	const canvasSpoofingSetting =
		options.canvasSpoofing ?? extraOptions?.canvasSpoofing ?? true;
	const isCanvasSpoofingDisabled = canvasSpoofingSetting === false;
	if (!isCanvasSpoofingDisabled) {
		const isCanvasConfigObject = typeof canvasSpoofingSetting === "object";
		if (isCanvasConfigObject) {
			const canvasDetails = canvasSpoofingSetting as {
				seed?: number;
				aaOffset?: number;
				aaCapOffset?: boolean;
			};
			configMap["canvas:seed"] = canvasDetails.seed ?? defaultCanvasSeed;
			configMap["canvas:aaOffset"] =
				canvasDetails.aaOffset ?? defaultAntiAliasingOffset;
			configMap["canvas:aaCapOffset"] = canvasDetails.aaCapOffset ?? true;
		} else {
			configMap["canvas:seed"] = defaultCanvasSeed;
			configMap["canvas:aaOffset"] = defaultAntiAliasingOffset;
			configMap["canvas:aaCapOffset"] = true;
		}
	}

	const humanizeSetting = options.humanize ?? extraOptions?.humanize;
	const hasHumanizeSetting = !!humanizeSetting;
	if (hasHumanizeSetting) {
		configMap.humanize = true;
		const isHumanizeNumeric = typeof humanizeSetting === "number";
		const isHumanizeObject = typeof humanizeSetting === "object";
		if (isHumanizeNumeric) {
			configMap["humanize:maxTime"] = humanizeSetting;
		} else if (isHumanizeObject) {
			const humanizeDetails = humanizeSetting as {
				maxTime?: number;
				minTime?: number;
				showCursor?: boolean;
			};
			const maxTimeValue = humanizeDetails.maxTime;
			const isMaxTimeNumber = typeof maxTimeValue === "number";
			if (isMaxTimeNumber) {
				configMap["humanize:maxTime"] = maxTimeValue;
			}
			const minTimeValue = humanizeDetails.minTime;
			const isMinTimeNumber = typeof minTimeValue === "number";
			if (isMinTimeNumber) {
				configMap["humanize:minTime"] = minTimeValue;
			}
			const showCursorValue = humanizeDetails.showCursor;
			const isShowCursorBoolean = typeof showCursorValue === "boolean";
			if (isShowCursorBoolean) {
				configMap.showcursor = showCursorValue;
			}
		}
	}

	if (hasActiveLocale) {
		handleLocales(activeLocale, configMap);
	}

	if (hasActiveTimezoneId) {
		configMap.timezone = activeTimezoneId;
	}

	const activeGeolocation = options.geolocation || extraOptions?.geolocation;
	const hasActiveGeolocation = !!activeGeolocation;
	if (hasActiveGeolocation) {
		configMap["geolocation:latitude"] = activeGeolocation.latitude;
		configMap["geolocation:longitude"] = activeGeolocation.longitude;
		const accuracyValue = activeGeolocation.accuracy;
		const isAccuracyNumber = typeof accuracyValue === "number";
		if (isAccuracyNumber) {
			configMap["geolocation:accuracy"] = accuracyValue;
		}
	}

	const activeWebrtc = options.webrtc || extraOptions?.webrtc;
	const hasActiveWebrtc = !!activeWebrtc;
	if (hasActiveWebrtc) {
		const ipv4Address = activeWebrtc.ipv4;
		const hasIpv4Address = !!ipv4Address;
		if (hasIpv4Address) {
			configMap["webrtc:ipv4"] = ipv4Address;
		}
		const ipv6Address = activeWebrtc.ipv6;
		const hasIpv6Address = !!ipv6Address;
		if (hasIpv6Address) {
			configMap["webrtc:ipv6"] = ipv6Address;
		}
		const localIpv4Address = activeWebrtc.localIpv4;
		const hasLocalIpv4Address = !!localIpv4Address;
		if (hasLocalIpv4Address) {
			configMap["webrtc:localipv4"] = localIpv4Address;
		}
		const localIpv6Address = activeWebrtc.localIpv6;
		const hasLocalIpv6Address = !!localIpv6Address;
		if (hasLocalIpv6Address) {
			configMap["webrtc:localipv6"] = localIpv6Address;
		}
	}

	const activeBattery = options.battery || extraOptions?.battery;
	const hasActiveBattery = !!activeBattery;
	if (hasActiveBattery) {
		const chargingStatus = activeBattery.charging;
		const isChargingBoolean = typeof chargingStatus === "boolean";
		if (isChargingBoolean) {
			configMap["battery:charging"] = chargingStatus;
		}
		const chargingTimeDuration = activeBattery.chargingTime;
		const isChargingTimeNumber = typeof chargingTimeDuration === "number";
		if (isChargingTimeNumber) {
			configMap["battery:chargingTime"] = chargingTimeDuration;
		}
		const dischargingTimeDuration = activeBattery.dischargingTime;
		const isDischargingTimeNumber = typeof dischargingTimeDuration === "number";
		if (isDischargingTimeNumber) {
			configMap["battery:dischargingTime"] = dischargingTimeDuration;
		}
		const batteryLevelFraction = activeBattery.level;
		const isBatteryLevelNumber = typeof batteryLevelFraction === "number";
		if (isBatteryLevelNumber) {
			configMap["battery:level"] = batteryLevelFraction;
		}
	}

	const activeMediaDevices = options.mediaDevices || extraOptions?.mediaDevices;
	const hasActiveMediaDevices = !!activeMediaDevices;
	if (hasActiveMediaDevices) {
		const isMediaDevicesEnabled = activeMediaDevices.enabled;
		const isMediaDevicesEnabledBoolean =
			typeof isMediaDevicesEnabled === "boolean";
		if (isMediaDevicesEnabledBoolean) {
			configMap["mediaDevices:enabled"] = isMediaDevicesEnabled;
		}
		const microsCount = activeMediaDevices.micros;
		const isMicrosCountNumber = typeof microsCount === "number";
		if (isMicrosCountNumber) {
			configMap["mediaDevices:micros"] = microsCount;
		}
		const webcamsCount = activeMediaDevices.webcams;
		const isWebcamsCountNumber = typeof webcamsCount === "number";
		if (isWebcamsCountNumber) {
			configMap["mediaDevices:webcams"] = webcamsCount;
		}
		const speakersCount = activeMediaDevices.speakers;
		const isSpeakersCountNumber = typeof speakersCount === "number";
		if (isSpeakersCountNumber) {
			configMap["mediaDevices:speakers"] = speakersCount;
		}
	}

	const activeSpeechVoices = options.speechVoices || extraOptions?.speechVoices;
	const hasActiveSpeechVoices = !!activeSpeechVoices;
	if (hasActiveSpeechVoices) {
		const hasFakeCompletion = activeSpeechVoices.fakeCompletion;
		const isFakeCompletionBoolean = typeof hasFakeCompletion === "boolean";
		if (isFakeCompletionBoolean) {
			configMap["voices:fakeCompletion"] = hasFakeCompletion;
		}
	}

	const memorySaverSetting = options.memorySaver ?? extraOptions?.memorySaver;
	const hasMemorySaver = !!memorySaverSetting;
	if (hasMemorySaver) {
		configMap.memorysaver = true;
	}

	const allowMainWorldSetting =
		options.allowMainWorld ?? extraOptions?.allowMainWorld;
	const hasAllowMainWorld = !!allowMainWorldSetting;
	if (hasAllowMainWorld) {
		configMap.allowMainWorld = true;
	}

	const disableWorldIsolationSetting =
		options.disableWorldIsolation ?? extraOptions?.disableWorldIsolation;
	const hasDisableWorldIsolation = !!disableWorldIsolationSetting;
	if (hasDisableWorldIsolation) {
		configMap.disableWorldIsolation = true;
	}

	const pdfViewerEnabledSetting =
		options.pdfViewerEnabled ?? extraOptions?.pdfViewerEnabled;
	const hasPdfViewerEnabled = !!pdfViewerEnabledSetting;
	if (hasPdfViewerEnabled) {
		configMap.pdfViewerEnabled = true;
	}

	const mediaSpoofCodecsSetting =
		options.mediaSpoofCodecs ?? extraOptions?.mediaSpoofCodecs;
	const hasMediaSpoofCodecs = !!mediaSpoofCodecsSetting;
	if (hasMediaSpoofCodecs) {
		configMap["media:spoof_codecs"] = true;
	}

	const allowAddonNewtabSetting =
		options.allowAddonNewtab ?? extraOptions?.allowAddonNewtab;
	const hasAllowAddonNewtab = !!allowAddonNewtabSetting;
	if (hasAllowAddonNewtab) {
		configMap.allowAddonNewtab = true;
	}

	const disableThemingSetting =
		options.disableTheming ?? extraOptions?.disableTheming;
	const hasDisableTheming = !!disableThemingSetting;
	if (hasDisableTheming) {
		configMap.disableTheming = true;
	}

	const showCursorSetting = options.showCursor ?? extraOptions?.showCursor;
	const hasShowCursor = !!showCursorSetting;
	if (hasShowCursor) {
		configMap.showcursor = true;
	}

	const certificatesList = options.certificates || extraOptions?.certificates;
	const isCertificatesArray = Array.isArray(certificatesList);
	const hasCertificateItems =
		isCertificatesArray && certificatesList.length > 0;
	const hasCertificates = isCertificatesArray && hasCertificateItems;
	if (hasCertificates) {
		configMap.certificates = certificatesList;
	}

	const configuredAddons: string[] = [];
	const customAddonsList = options.addons || extraOptions?.addons;
	const hasCustomAddonsList = !!customAddonsList;
	if (hasCustomAddonsList) {
		for (const addonDirectoryCandidate of customAddonsList) {
			const isExistingAddonDirectory = fs.existsSync(addonDirectoryCandidate);
			if (isExistingAddonDirectory) {
				configuredAddons.push(addonDirectoryCandidate);
			}
		}
	}

	const hasConfiguredAddons = configuredAddons.length > 0;
	if (hasConfiguredAddons) {
		configMap.addons = configuredAddons;
	}

	const jsonString = JSON.stringify(configMap);
	const chunkSize = isWindows ? 2047 : 32767;
	const environmentVariables: Record<string, string> = {
		...(process.env as Record<string, string>),
		...options.env,
	};

	const totalLength = jsonString.length;
	for (let offset = 0; offset < totalLength; offset += chunkSize) {
		const chunk = jsonString.slice(offset, offset + chunkSize);
		const divisionIndex = offset / chunkSize;
		const chunkIndex = Math.floor(divisionIndex) + 1;
		const environmentVariableName = `CAMOU_CONFIG_${chunkIndex}`;
		environmentVariables[environmentVariableName] = chunk;
	}

	const virtualDisplaySetting =
		options.virtualDisplay ?? extraOptions?.virtualDisplay;
	const hasVirtualDisplay = !!virtualDisplaySetting;
	if (hasVirtualDisplay) {
		const isStringDisplay = typeof virtualDisplaySetting === "string";
		if (isStringDisplay) {
			const displayString = virtualDisplaySetting as string;
			environmentVariables.DISPLAY = displayString;
		} else {
			const existingDisplay =
				environmentVariables.DISPLAY || process.env.DISPLAY;
			const hasExistingDisplay = !!existingDisplay;
			if (hasExistingDisplay) {
				environmentVariables.DISPLAY = existingDisplay;
			} else {
				environmentVariables.DISPLAY = ":99";
			}
		}
	}

	const isLinuxHost = os.platform() === "linux";
	if (isLinuxHost) {
		const executableDirectory = path.dirname(options.executablePath);
		const targetSubdirectory =
			targetOperatingSystem === "win"
				? "windows"
				: targetOperatingSystem === "mac"
					? "macos"
					: "linux";
		const bundledFontconfigDirectory = path.join(
			executableDirectory,
			"fontconfig",
			targetSubdirectory,
		);
		const hasBundledFontconfig = fs.existsSync(bundledFontconfigDirectory);
		if (hasBundledFontconfig) {
			environmentVariables.FONTCONFIG_PATH = bundledFontconfigDirectory;
		} else {
			const homeDirectory = os.homedir();
			const fontconfigDirectory = path.join(
				homeDirectory,
				".cache",
				"camoufox",
				"fontconfig",
			);
			const hasFontconfigDirectory = fs.existsSync(fontconfigDirectory);
			if (hasFontconfigDirectory) {
				environmentVariables.FONTCONFIG_PATH = fontconfigDirectory;
			}
		}
	}

	const firefoxUserPrefs: Record<string, string | number | boolean> = {
		"webgl.enable-webgl2": webGl2Enabled,
		"webgl.force-enabled": true,
		"browser.sessionhistory.max_entries": 10,
		"browser.cache.memory.enable": true,
		"browser.cache.disk_cache_ssl": true,
		"browser.cache.disk.smart_size.enabled": true,
		"privacy.trackingprotection.enabled": false,
		"privacy.donottrackheader.enabled": false,
		"dom.donottrack.enabled": false,
		"privacy.globalprivacycontrol.enabled": false,
		"places.history.enabled": true,
		"dom.webnotifications.enabled": false,
		"network.cookie.cookieBehavior": 0,
		"media.peerconnection.ice.default_address_only": true,
		...options.firefoxUserPrefs,
		...extraOptions?.firefoxUserPrefs,
	};

	if (isWebglBlocked) {
		firefoxUserPrefs["webgl.disabled"] = true;
	}

	const blockImagesSetting = options.blockImages ?? extraOptions?.blockImages;
	const hasBlockImages = !!blockImagesSetting;
	if (hasBlockImages) {
		firefoxUserPrefs["permissions.default.image"] = 2;
	}

	const blockWebrtcSetting = options.blockWebRTC ?? extraOptions?.blockWebRTC;
	const hasBlockWebrtc = !!blockWebrtcSetting;
	if (hasBlockWebrtc) {
		firefoxUserPrefs["media.peerconnection.enabled"] = false;
	}

	const disableCoopSetting = options.disableCoop ?? extraOptions?.disableCoop;
	const hasDisableCoop = !!disableCoopSetting;
	if (hasDisableCoop) {
		firefoxUserPrefs["browser.tabs.remote.useCrossOriginOpenerPolicy"] = false;
	}

	const customFontsOnlySetting =
		options.customFontsOnly ?? extraOptions?.customFontsOnly;
	const hasCustomFontsOnly = !!customFontsOnlySetting;
	if (hasCustomFontsOnly) {
		firefoxUserPrefs["gfx.bundled-fonts.activate"] = 0;
	}

	const disableIpv6Setting =
		options.disableIPv6 ?? extraOptions?.disableIPv6 ?? true;
	firefoxUserPrefs["network.dns.disableIPv6"] = disableIpv6Setting;
	const dnsOverHttpsSetting =
		options.dnsOverHttpsUri ?? extraOptions?.dnsOverHttpsUri;
	const customTrrMode = options.firefoxUserPrefs?.["network.trr.mode"];
	const isCustomTrrString = typeof customTrrMode === "string";
	const isCustomTrrNumber = typeof customTrrMode === "number";
	const isCustomTrrBoolean = typeof customTrrMode === "boolean";
	const hasCustomTrr =
		isCustomTrrString || isCustomTrrNumber || isCustomTrrBoolean;
	const hasActiveProxy = !!options.proxy;
	if (hasCustomTrr) {
		firefoxUserPrefs["network.trr.mode"] = customTrrMode;
	} else if (hasActiveProxy) {
		firefoxUserPrefs["network.trr.mode"] = 5;
		const proxyServerString =
			typeof options.proxy === "string"
				? options.proxy
				: options.proxy?.server || "";
		const isSocksProxy =
			proxyServerString.startsWith("socks5://") ||
			proxyServerString.startsWith("socks://");
		if (isSocksProxy) {
			firefoxUserPrefs["network.proxy.socks_remote_dns"] = true;
		}
	} else {
		const isDnsOverHttpsDisabled = dnsOverHttpsSetting === false;
		if (isDnsOverHttpsDisabled) {
			firefoxUserPrefs["network.trr.mode"] = 5;
		} else {
			firefoxUserPrefs["network.trr.mode"] = 2;
			const isDnsOverHttpsCustomUri = typeof dnsOverHttpsSetting === "string";
			const resolvedDnsOverHttpsUri = isDnsOverHttpsCustomUri
				? dnsOverHttpsSetting
				: "https://1.1.1.1/dns-query";
			firefoxUserPrefs["network.trr.uri"] = resolvedDnsOverHttpsUri;
		}
	}

	const enableCacheSetting = options.enableCache ?? extraOptions?.enableCache;
	const hasEnableCache = !!enableCacheSetting;
	if (hasEnableCache) {
		firefoxUserPrefs["browser.sessionhistory.max_entries"] = 10;
		firefoxUserPrefs["browser.sessionhistory.max_total_viewers"] = -1;
		firefoxUserPrefs["browser.cache.memory.enable"] = true;
		firefoxUserPrefs["browser.cache.disk_cache_ssl"] = true;
		firefoxUserPrefs["browser.cache.disk.smart_size.enabled"] = true;
	}

	let parsedProxyUrl: URL | null = null;
	const providedProxy = options.proxy;
	const hasProvidedProxy = !!providedProxy;
	if (hasProvidedProxy) {
		const isProxyString = typeof providedProxy === "string";
		if (isProxyString) {
			const proxyStringValue = providedProxy as string;
			parsedProxyUrl = new URL(proxyStringValue);
		} else {
			const proxyObjectValue = providedProxy as {
				server: string;
				username?: string;
				password?: string;
				bypass?: string;
			};
			const serverString = proxyObjectValue.server;
			const hasProtocol =
				serverString.startsWith("http://") ||
				serverString.startsWith("https://") ||
				serverString.startsWith("socks5://") ||
				serverString.startsWith("socks://");
			const normalizedServerString = hasProtocol
				? serverString
				: `http://${serverString}`;
			parsedProxyUrl = new URL(normalizedServerString);
			const proxyUsername = proxyObjectValue.username;
			const hasProxyUsername = !!proxyUsername;
			if (hasProxyUsername) {
				parsedProxyUrl.username = proxyUsername;
			}
			const proxyPassword = proxyObjectValue.password;
			const hasProxyPassword = !!proxyPassword;
			if (hasProxyPassword) {
				parsedProxyUrl.password = proxyPassword;
			}
		}
	}

	let launchProxyConfiguration:
		| {
				server: string;
				username?: string;
				password?: string;
				bypass?: string;
		  }
		| undefined;

	const resolvedProxyUrl = parsedProxyUrl;
	const hasParsedProxyUrl = !!resolvedProxyUrl;
	if (hasParsedProxyUrl) {
		const protocol = resolvedProxyUrl.protocol;
		const host = resolvedProxyUrl.host;
		const proxyOrigin = `${protocol}//${host}`;
		const usernameValue = resolvedProxyUrl.username || undefined;
		const passwordValue = resolvedProxyUrl.password || undefined;
		const isProxyObject = typeof providedProxy === "object";
		const bypassValue = isProxyObject
			? (providedProxy as { bypass?: string })?.bypass
			: undefined;
		launchProxyConfiguration = {
			server: proxyOrigin,
			username: usernameValue,
			password: passwordValue,
			bypass: bypassValue,
		};
	}

	const launchArguments = options.args || [];
	const isHeadless = options.headless ?? true;
	const executablePath = options.executablePath;

	return {
		executablePath: executablePath,
		args: launchArguments,
		env: environmentVariables,
		firefoxUserPrefs: firefoxUserPrefs,
		headless: isHeadless,
		proxy: launchProxyConfiguration,
	};
};
