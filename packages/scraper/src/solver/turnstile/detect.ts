import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const TURNSTILE_PATTERNS = [
	/challenges\.cloudflare\.com\/turnstile/i,
	/cf-turnstile/i,
	/cf-chl-widget/i,
	/name="cf-turnstile-response"/i,
	/class="cf-turnstile"/i,
	/data-sitekey/i,
];

export const detectTurnstileBlocked = (context: TDetectionContext): boolean => {
	return matchAnyPattern(TURNSTILE_PATTERNS, context.html);
};

export const detectTurnstileActive = (context: TDetectionContext): boolean => {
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
	const hasActiveCloudflareChallenge =
		hasChallengeForm ||
		hasChallengeStage ||
		hasChallengeRunning ||
		hasBrowserVerification ||
		hasBlockedHeadline ||
		hasChallengeHeadline;
	const hasTurnstileClass = context.html.includes('class="cf-turnstile"');
	const hasTurnstileResponse = context.html.includes(
		'name="cf-turnstile-response"',
	);
	const hasTurnstileWidget = hasTurnstileClass || hasTurnstileResponse;
	return hasActiveCloudflareChallenge && hasTurnstileWidget;
};
