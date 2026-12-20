import { type TDetectionContext, matchAnyPattern } from "../../domain/index.ts";

export const SIGNALSCIENCES_PATTERNS = [
	/x-sigsci/i,
	/sigsci/i,
	/signal sciences/i,
	/fastly security check/i,
];

export const detectSignalSciencesBlocked = (
	context: TDetectionContext,
): boolean => {
	const signalSciencesRequestIdHeader =
		context.normalizedHeaders["x-sigsci-request-id"];
	const hasSignalSciencesRequestIdHeader = !!signalSciencesRequestIdHeader;
	const signalSciencesAgentResponseHeader =
		context.normalizedHeaders["x-sigsci-agent-response"];
	const hasSignalSciencesAgentResponseHeader =
		!!signalSciencesAgentResponseHeader;
	const hasSignalSciencesHeader =
		hasSignalSciencesRequestIdHeader || hasSignalSciencesAgentResponseHeader;
	const hasSignalSciencesPattern = matchAnyPattern(
		SIGNALSCIENCES_PATTERNS,
		context.html,
	);
	const isBlocked = hasSignalSciencesPattern || hasSignalSciencesHeader;
	return isBlocked;
};
