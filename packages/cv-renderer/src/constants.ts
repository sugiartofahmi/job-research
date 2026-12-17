export const CV_RENDERER_ERROR_CODE = {
	TEMPLATE_NOT_FOUND: "CV_TEMPLATE_NOT_FOUND",
	COMPILE_FAILED: "CV_COMPILE_FAILED",
	COMPILER_NOT_FOUND: "CV_COMPILER_NOT_FOUND",
	COMPILE_TIMEOUT: "CV_COMPILE_TIMEOUT",
} as const;

export type TCvRendererErrorCode =
	(typeof CV_RENDERER_ERROR_CODE)[keyof typeof CV_RENDERER_ERROR_CODE];

export const LATEX_ICON = {
	PHONE: "\\iconphone",
	MAIL: "\\iconmail",
	GLOBE: "\\iconglobe",
	GITHUB: "\\icongithub",
	LINKEDIN: "\\iconlinkedin",
	PIN: "\\iconpin",
} as const;

export const ALLOWED_URL_PROTOCOLS: readonly string[] = ["https:", "http:"];

export const DEFAULT_TECTONIC_BINARY = "tectonic";
export const DEFAULT_COMPILE_TIMEOUT_MS = 30_000;
export const TEMP_DIR_PREFIX = "cv-compile-";
export const MAIN_TEX_FILENAME = "main.tex";
export const MAIN_PDF_FILENAME = "main.pdf";
export const PREAMBLE_FILENAME = "preamble.tex";
export const FONTS_DIRNAME = "fonts";
export const PRESENT_LABEL = "Present";
export const PDF_HEADER_PREFIX = "%PDF-";
