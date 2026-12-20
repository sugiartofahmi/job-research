import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const CLOUDFLARE_PATTERNS = [
	/_cf_chl_/i,
	/cf-chl-/i,
	/_cf_chl_opt/i,
	/__cf_chl_tk/i,
	/challenge-platform\/(?:h\/[bg]\/)?orchestrate/i,
	/cdn-cgi\/challenge-platform\/.*orchestrate/i,
	/challenges\.cloudflare\.com/i,
	/challenge-platform\/h\//i,
	/id="challenge-form"/i,
	/id="challenge-stage"/i,
	/id="challenge-spinner"/i,
	/id="challenge-error-text"/i,
	/class="cf-browser-verification"/i,
	/id="cf-wrapper"/i,
	/cloudflare-static/i,
	/cf_clearance/i,
];

export const detectCloudflareBlocked = (
	context: TDetectionContext,
): boolean => {
	const cloudflareRayHeader = context.normalizedHeaders["cf-ray"];
	const hasCloudflareRay = !!cloudflareRayHeader;
	const serverHeader = context.normalizedHeaders.server;
	const hasServerHeader = !!serverHeader;
	const isCloudflareServer =
		hasServerHeader && serverHeader.includes("cloudflare");
	const hasCloudflareHeader = hasCloudflareRay || isCloudflareServer;
	const hasCloudflarePattern = matchAnyPattern(
		CLOUDFLARE_PATTERNS,
		context.html,
	);
	return hasCloudflarePattern || hasCloudflareHeader;
};

export const detectCloudflareActive = (context: TDetectionContext): boolean => {
	const hasChallengeForm = context.html.includes('id="challenge-form"');
	const hasChallengeStage = context.html.includes('id="challenge-stage"');
	const hasChallengeRunning = context.html.includes('id="challenge-running"');
	const hasBrowserVerification = context.html.includes(
		'class="cf-browser-verification"',
	);
	const hasBlockedHeadline = context.html.includes(
		'data-translate="blocked_why_headline"',
	);
	const hasChallengeHeadline = context.html.includes(
		'data-translate="challenge_headline"',
	);
	return (
		hasChallengeForm ||
		hasChallengeStage ||
		hasChallengeRunning ||
		hasBrowserVerification ||
		hasBlockedHeadline ||
		hasChallengeHeadline
	);
};
