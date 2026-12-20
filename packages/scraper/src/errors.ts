import type { TScraperErrorCode } from "./constants.ts";

export class ScraperError extends Error {
	readonly code: TScraperErrorCode;
	readonly statusCode?: number;
	readonly details?: string;

	constructor(
		code: TScraperErrorCode,
		message: string,
		statusCode?: number,
		details?: string,
	) {
		super(message);
		this.name = "ScraperError";
		this.code = code;
		this.statusCode = statusCode;
		this.details = details;
	}
}
