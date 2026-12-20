import type { ILlmProvider, TLlmMessage } from "../../domain/index.ts";

export type TCaptchaSolveOptions = {
	instruction?: string;
	mimeType?: string;
};

export type TSolveCaptcha = (
	imageBase64: string,
	options?: TCaptchaSolveOptions,
) => Promise<string>;

export const makeSolveCaptcha = (provider: ILlmProvider): TSolveCaptcha => {
	return async (
		imageBase64: string,
		options?: TCaptchaSolveOptions,
	): Promise<string> => {
		const instructionText =
			options?.instruction ||
			'Inspect this interactive UI verification component layout. Determine the primary center coordinates of the checkbox or interactive button: {"action":"click","x":20,"y":20}. Return valid JSON.';

		const mimeType = options?.mimeType || "image/png";

		let base64String = "";
		const isBuffer = Buffer.isBuffer(imageBase64);
		const isStringInput = typeof imageBase64 === "string";
		const isObjectInput = typeof imageBase64 === "object";
		const isNonNullInput = !!imageBase64;
		const isSerializedObject = isObjectInput && isNonNullInput;
		if (isBuffer) {
			const buffer = imageBase64 as unknown as Buffer;
			base64String = buffer.toString("base64");
		} else if (isStringInput) {
			base64String = imageBase64;
		} else if (isSerializedObject) {
			const maybeBuffer = imageBase64 as { type?: unknown; data?: unknown };
			const isBufferType = maybeBuffer.type === "Buffer";
			const hasBufferDataArray = Array.isArray(maybeBuffer.data);
			const isSerializedBuffer = isBufferType && hasBufferDataArray;
			if (isSerializedBuffer) {
				const bufferData = maybeBuffer.data as number[];
				const buffer = Buffer.from(bufferData);
				base64String = buffer.toString("base64");
			}
		}

		const cleanBase64 = base64String
			.replace(/^data:image\/[a-z]+;base64,/, "")
			.trim();

		const message: TLlmMessage = {
			role: "user",
			content: instructionText,
			parts: [
				{
					inlineData: {
						mimeType: mimeType,
						data: cleanBase64,
					},
				},
				{
					text: instructionText,
				},
			],
		};

		const generateOptions = {
			temperature: 0.1,
		};

		const result = await provider.generateText([message], generateOptions);
		const solutionText = result.text.trim();
		return solutionText;
	};
};
