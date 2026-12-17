import { AI_ERROR_CODE, AI_PROVIDER_TYPE } from "./constants.ts";
import { AiError } from "./errors.ts";
import {
	createGeminiProvider,
	type TGeminiProviderConfig,
} from "./gemini-provider.ts";
import type { TAiGenerateStructuredFn, TAiProvider } from "./types.ts";

export type TAiProviderConfig = {
	provider?: TAiProvider;
	gemini?: TGeminiProviderConfig;
};

const createUnconfiguredAiProvider = (): TAiProvider => {
	const generateStructured: TAiGenerateStructuredFn = async () => {
		throw new AiError(
			AI_ERROR_CODE.NOT_CONFIGURED,
			"AI provider is not configured",
		);
	};

	return {
		providerType: AI_PROVIDER_TYPE.CUSTOM,
		generateStructured,
	};
};

export const buildAiProvider = (config?: TAiProviderConfig): TAiProvider => {
	const customProvider = config?.provider;
	const geminiConfig = config?.gemini;
	const resolvedFallback = geminiConfig
		? createGeminiProvider(geminiConfig)
		: createUnconfiguredAiProvider();
	return customProvider ?? resolvedFallback;
};
