import type { TCvTemplate, TCvTemplateUpdateInput } from "@app/schemas";
import { Effect } from "effect";
import { toCvTemplateDto } from "#/cv-template/application/to-cv-template-dto.ts";
import {
	CvTemplateRepo,
	type TCvTemplateRepoId,
} from "#/cv-template/domain/cv-template.ts";
import { type EDatabase, ENotFound } from "#/shared/errors.ts";

export const cvTemplateUpdate = Effect.fn("cvTemplateUpdate")(function* (
	input: TCvTemplateUpdateInput,
): Effect.fn.Return<TCvTemplate, ENotFound | EDatabase, TCvTemplateRepoId> {
	const cvTemplateRepo = yield* CvTemplateRepo;
	const existing = yield* cvTemplateRepo.findById(input.id);
	const isTemplateMissing = !existing;
	if (isTemplateMissing) {
		const notFoundError = new ENotFound({
			message: "CV template not found",
		});
		return yield* notFoundError;
	}

	const rawDescription = input.description;
	const isDescriptionCleared = rawDescription === null;
	const description = isDescriptionCleared ? "" : rawDescription;
	const updated = yield* cvTemplateRepo.updateById({
		id: input.id,
		name: input.name,
		description,
		isActive: input.isActive,
	});
	const isUpdateMissing = !updated;
	if (isUpdateMissing) {
		const updateNotFoundError = new ENotFound({
			message: "CV template not found",
		});
		return yield* updateNotFoundError;
	}

	return toCvTemplateDto(updated);
});
