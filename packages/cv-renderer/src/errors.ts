import type { TCvRendererErrorCode } from "./constants.ts";

export class CvRendererError extends Error {
	readonly code: TCvRendererErrorCode;
	readonly details?: string;

	constructor(code: TCvRendererErrorCode, message: string, details?: string) {
		super(message);
		this.name = "CvRendererError";
		this.code = code;
		this.details = details;
	}
}
