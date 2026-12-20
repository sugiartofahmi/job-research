import {
	GRID_JSON_SCHEMA,
	type ILlmProvider,
	type TCaptchaGridSolveOptions,
	type TCaptchaGridSolveResult,
	type TGridSelection,
	type TLlmMessage,
	buildGridInstruction,
	parseGridSelection,
} from "../../domain/index.ts";

const stripDataUrlPrefix = (rawBase64: string): string => {
	const cleaned = rawBase64.replace(/^data:image\/[a-z+]+;base64,/, "").trim();
	return cleaned;
};

export type TSolveCaptchaGrid = (
	imageBase64: string,
	options?: TCaptchaGridSolveOptions,
) => Promise<TCaptchaGridSolveResult | null>;

export const makeSolveCaptchaGrid = (
	provider: ILlmProvider,
): TSolveCaptchaGrid => {
	return async (
		imageBase64: string,
		options?: TCaptchaGridSolveOptions,
	): Promise<TCaptchaGridSolveResult | null> => {
		const instruction = buildGridInstruction(options);
		const mimeType = options?.mimeType || "image/png";
		const cleanBase64 = stripDataUrlPrefix(imageBase64);

		const message: TLlmMessage = {
			role: "user",
			content: instruction,
			parts: [
				{
					inlineData: {
						mimeType: mimeType,
						data: cleanBase64,
					},
				},
				{
					text: instruction,
				},
			],
		};

		const generateOptions = {
			temperature: 0.1,
			jsonSchema: GRID_JSON_SCHEMA,
		};

		const messages: TLlmMessage[] = [message];
		let rawPayload: unknown = null;
		let rawText = "";
		try {
			rawPayload = await provider.generateJson<Record<string, unknown>>(
				messages,
				generateOptions,
			);
			rawText = JSON.stringify(rawPayload);
		} catch (jsonError: unknown) {
			const errorMessage =
				jsonError instanceof Error ? jsonError.message : String(jsonError);
			const generationResult = await provider.generateText(
				messages,
				generateOptions,
			);
			rawText = generationResult.text.trim();
			const cleanedText = rawText
				.replace(/^```json\s*|^```\s*|```$/gm, "")
				.trim();
			try {
				rawPayload = JSON.parse(cleanedText);
			} catch (parseError: unknown) {
				const parseErrorMessage =
					parseError instanceof Error ? parseError.message : String(parseError);
				throw new Error(
					`[captcha-grid:parse] failed to parse llm selection (jsonError=${errorMessage}, parseError=${parseErrorMessage}): ${rawText}`,
				);
			}
		}

		const selection: TGridSelection | null = parseGridSelection(
			rawPayload,
			options,
		);
		const isSelectionMissing = !selection;
		if (isSelectionMissing) {
			return null;
		}

		return {
			selection: selection,
			rawText: rawText,
		};
	};
};
