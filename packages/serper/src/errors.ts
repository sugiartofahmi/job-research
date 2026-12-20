import type { TSerperErrorCode } from "./constants.ts";

export class SerperError extends Error {
	readonly code: TSerperErrorCode;
	readonly statusCode?: number;
	readonly details?: string;

	constructor(
		code: TSerperErrorCode,
		message: string,
		statusCode?: number,
		details?: string,
	) {
		super(message);
		this.name = "SerperError";
		this.code = code;
		this.statusCode = statusCode;
		this.details = details;
	}
}
