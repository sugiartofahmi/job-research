import type { TCvTemplate } from "@app/schemas";
import { Effect } from "effect";
import { CvTemplateRepo, type TCvTemplateRepoId } from "#/cv-template/index.ts";
import { type EDatabase, ENotFound } from "#/shared/errors.ts";

export const profilePreviewCv = (
	cvTemplateId: string,
): Effect.Effect<TCvTemplate, ENotFound | EDatabase, TCvTemplateRepoId> =>
	Effect.gen(function* () {
		const cvTemplateRepo = yield* CvTemplateRepo;
		const templateRow = yield* cvTemplateRepo.findById(cvTemplateId);
		const isTemplateMissing = templateRow === null;
		if (isTemplateMissing) {
			const notFoundError = new ENotFound({
				message: "CV template not found",
			});
			return yield* notFoundError;
		}

		return {
			id: templateRow.id,
			key: templateRow.key,
			name: templateRow.name,
			description: templateRow.description,
			isActive: templateRow.isActive,
			createdAt: templateRow.createdAt.toISOString(),
			updatedAt: templateRow.updatedAt.toISOString(),
		};
	});
