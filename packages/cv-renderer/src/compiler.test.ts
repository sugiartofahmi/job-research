import { CV_TEMPLATE_KEY } from "@app/schemas";
import { describe, expect, it } from "vitest";
import { createTexCompiler } from "./compiler.ts";
import { CV_RENDERER_ERROR_CODE, PDF_HEADER_PREFIX } from "./constants.ts";
import { CvRendererError } from "./errors.ts";
import { SAMPLE_FULL_CV } from "./render.test.ts";
import { renderCvTex } from "./templates/registry.ts";

describe("createTexCompiler", () => {
	it("compiles rendered LaTeX into a valid PDF buffer using tectonic", async () => {
		const texSource = renderCvTex(CV_TEMPLATE_KEY.GENERAL_ATS, SAMPLE_FULL_CV);
		const compiler = createTexCompiler();

		const pdfBuffer = await compiler.compileTexToPdf(texSource);
		const header = pdfBuffer
			.subarray(0, PDF_HEADER_PREFIX.length)
			.toString("ascii");

		expect(header).toBe(PDF_HEADER_PREFIX);
		expect(pdfBuffer.byteLength).toBeGreaterThan(5_000);
	}, 30_000);

	it("throws COMPILER_NOT_FOUND when tectonic binary is missing", async () => {
		const compiler = createTexCompiler({
			binaryPath: "nonexistent-tectonic-binary-xyz",
		});

		const texSource = renderCvTex(CV_TEMPLATE_KEY.GENERAL_ATS, SAMPLE_FULL_CV);

		await expect(compiler.compileTexToPdf(texSource)).rejects.toMatchObject({
			name: CvRendererError.name,
			code: CV_RENDERER_ERROR_CODE.COMPILER_NOT_FOUND,
		});
	});
});
