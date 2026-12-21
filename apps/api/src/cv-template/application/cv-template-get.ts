import type { TCvTemplate, TCvTemplateIdInput } from "@app/schemas";
import { Effect } from "effect";
import { toCvTemplateDto } from "#/cv-template/application/to-cv-template-dto.ts";
import {
	CvTemplateRepo,
	type TCvTemplateRepoId,
} from "#/cv-template/domain/cv-template.ts";
import { type EDatabase, ENotFound } from "#/shared/errors.ts";

export const cvTemplateGet = Effect.fn("cvTemplateGet")(function* (
	input: TCvTemplateIdInput,
): Effect.fn.Return<TCvTemplate, ENotFound | EDatabase, TCvTemplateRepoId> {
	const cvTemplateRepo = yield* CvTemplateRepo;
	const row = yield* cvTemplateRepo.findById(input.id);
	const isTemplateMissing = !row;
	if (isTemplateMissing) {
		const notFoundError = new ENotFound({
			message: "CV template not found",
		});
		return yield* notFoundError;
	}

	return toCvTemplateDto(row);
});
