import type { TCvTemplateIdInput } from "@app/schemas";
import { Effect } from "effect";
import {
	CvTemplateRepo,
	type TCvTemplateRepoId,
} from "#/cv-template/domain/cv-template.ts";
import { type EDatabase, ENotFound } from "#/shared/errors.ts";

export const cvTemplateDelete = Effect.fn("cvTemplateDelete")(function* (
	input: TCvTemplateIdInput,
): Effect.fn.Return<
	TCvTemplateIdInput,
	ENotFound | EDatabase,
	TCvTemplateRepoId
> {
	const cvTemplateRepo = yield* CvTemplateRepo;
	const deleted = yield* cvTemplateRepo.deleteById(input.id);
	const isNotDeleted = !deleted;
	if (isNotDeleted) {
		const notFoundError = new ENotFound({
			message: "CV template not found",
		});
		return yield* notFoundError;
	}

	return { id: input.id };
});
