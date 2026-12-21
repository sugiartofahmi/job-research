import type {
	TCvTemplate,
	TCvTemplateCreateInput,
	TCvTemplateKey,
} from "@app/schemas";
import { Effect } from "effect";
import { toCvTemplateDto } from "#/cv-template/application/to-cv-template-dto.ts";
import {
	CvTemplateRepo,
	type TCvTemplateRepoId,
} from "#/cv-template/domain/cv-template.ts";
import { EConflict, type EDatabase } from "#/shared/errors.ts";

export const cvTemplateCreate = Effect.fn("cvTemplateCreate")(function* (
	input: TCvTemplateCreateInput,
): Effect.fn.Return<TCvTemplate, EConflict | EDatabase, TCvTemplateRepoId> {
	const cvTemplateRepo = yield* CvTemplateRepo;
	const templateKey = input.key as TCvTemplateKey;
	const existing = yield* cvTemplateRepo.findByKey(templateKey);
	const isKeyTaken = !!existing;
	if (isKeyTaken) {
		const conflictError = new EConflict({
			message: "CV template key already exists",
		});
		return yield* conflictError;
	}

	const created = yield* cvTemplateRepo.create({
		key: templateKey,
		name: input.name,
		description: input.description ?? "",
		thumbnailFilePath: null,
		isActive: input.isActive,
		isDefault: false,
	});

	return toCvTemplateDto(created);
});
