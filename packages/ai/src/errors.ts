import type { TAiErrorCode } from "./constants.ts";

export class AiError extends Error {
	readonly code: TAiErrorCode;
	readonly statusCode?: number;
	readonly details?: string;

	constructor(
		code: TAiErrorCode,
		message: string,
		statusCode?: number,
		details?: string,
	) {
		super(message);
		this.name = "AiError";
		this.code = code;
		this.statusCode = statusCode;
		this.details = details;
	}
}
