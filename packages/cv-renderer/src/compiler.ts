import { execFile } from "node:child_process";
import {
	cp,
	mkdtemp,
	readFile,
	rm,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
	CV_RENDERER_ERROR_CODE,
	DEFAULT_COMPILE_TIMEOUT_MS,
	DEFAULT_TECTONIC_BINARY,
	FONTS_DIRNAME,
	MAIN_PDF_FILENAME,
	MAIN_TEX_FILENAME,
	PDF_HEADER_PREFIX,
	PREAMBLE_FILENAME,
	TEMP_DIR_PREFIX,
} from "./constants.ts";
import { CvRendererError } from "./errors.ts";

const execFileAsync = promisify(execFile);

export type TTexCompilerOptions = {
	binaryPath?: string;
	timeoutMs?: number;
};

export type TTexCompiler = {
	compileTexToPdf: (texSource: string) => Promise<Buffer>;
};

const resolveAssetsDirectory = (): string => {
	const currentFilePath = fileURLToPath(import.meta.url);
	const currentDirectory = dirname(currentFilePath);
	return resolve(currentDirectory, "../assets");
};

const isErrnoException = (
	error: unknown,
): error is NodeJS.ErrnoException & { stderr?: string; killed?: boolean } =>
	error instanceof Error;

export const createTexCompiler = (
	options?: TTexCompilerOptions,
): TTexCompiler => {
	const binaryPath = options?.binaryPath ?? DEFAULT_TECTONIC_BINARY;
	const timeoutMs = options?.timeoutMs ?? DEFAULT_COMPILE_TIMEOUT_MS;
	const assetsDirectory = resolveAssetsDirectory();
	const sourcePreamblePath = join(assetsDirectory, PREAMBLE_FILENAME);
	const sourceFontsPath = join(assetsDirectory, FONTS_DIRNAME);

	const compileTexToPdf = async (texSource: string): Promise<Buffer> => {
		const prefixPath = join(tmpdir(), TEMP_DIR_PREFIX);
		const workingDirectory = await mkdtemp(prefixPath);

		try {
			const targetPreamblePath = join(workingDirectory, PREAMBLE_FILENAME);
			const targetFontsPath = join(workingDirectory, FONTS_DIRNAME);
			const mainTexPath = join(workingDirectory, MAIN_TEX_FILENAME);
			const mainPdfPath = join(workingDirectory, MAIN_PDF_FILENAME);

			await cp(sourcePreamblePath, targetPreamblePath);
			await symlink(sourceFontsPath, targetFontsPath);
			await writeFile(mainTexPath, texSource, "utf8");

			await execFileAsync(binaryPath, [MAIN_TEX_FILENAME], {
				cwd: workingDirectory,
				timeout: timeoutMs,
			});

			const pdfBuffer = await readFile(mainPdfPath);
			const pdfHeader = pdfBuffer
				.subarray(0, PDF_HEADER_PREFIX.length)
				.toString("ascii");
			const isValidPdf = pdfHeader === PDF_HEADER_PREFIX;
			if (!isValidPdf) {
				throw new CvRendererError(
					CV_RENDERER_ERROR_CODE.COMPILE_FAILED,
					"Compiled output is not a valid PDF document",
				);
			}

			return pdfBuffer;
		} catch (error) {
			const isAlreadyRendererError = error instanceof CvRendererError;
			if (isAlreadyRendererError) {
				throw error;
			}

			const isNodeError = isErrnoException(error);
			if (isNodeError) {
				const isMissingBinary = error.code === "ENOENT";
				if (isMissingBinary) {
					throw new CvRendererError(
						CV_RENDERER_ERROR_CODE.COMPILER_NOT_FOUND,
						`LaTeX compiler binary not found: ${binaryPath}`,
					);
				}

				const isTimedOut = error.killed === true;
				if (isTimedOut) {
					throw new CvRendererError(
						CV_RENDERER_ERROR_CODE.COMPILE_TIMEOUT,
						`LaTeX compilation timed out after ${timeoutMs}ms`,
					);
				}

				const stderrText =
					typeof error.stderr === "string" ? error.stderr.trim() : "";
				throw new CvRendererError(
					CV_RENDERER_ERROR_CODE.COMPILE_FAILED,
					"LaTeX compilation failed",
					stderrText,
				);
			}

			throw new CvRendererError(
				CV_RENDERER_ERROR_CODE.COMPILE_FAILED,
				"LaTeX compilation failed with an unexpected error",
			);
		} finally {
			await rm(workingDirectory, { recursive: true, force: true });
		}
	};

	return { compileTexToPdf };
};
