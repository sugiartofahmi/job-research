import {
	APPLICATION_CV_STATUS,
	type TApplication,
	type TApplicationUpdateCvInput,
} from "@app/schemas";
import { Effect } from "effect";
import { toApplicationDto } from "#/application/application/to-application-dto.ts";
import {
	APPLICATION_ERROR_MESSAGE,
	ApplicationRepo,
	type TApplicationCvRecord,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { CvTemplateRepo, type TCvTemplateRepoId } from "#/cv-template/index.ts";
import {
	EBadRequest,
	EConflict,
	type EDatabase,
	ENotFound,
} from "#/shared/errors.ts";

const resolveTemplateId = (
	requestedTemplateId: string | undefined,
	existingCv: TApplicationCvRecord | null,
): Effect.Effect<
	string,
	ENotFound | EBadRequest | EDatabase,
	TCvTemplateRepoId
> =>
	Effect.gen(function* () {
		const cvTemplateRepo = yield* CvTemplateRepo;
		const hasRequestedTemplate = !!requestedTemplateId;
		if (hasRequestedTemplate) {
			const foundTemplate = yield* cvTemplateRepo.findById(requestedTemplateId);
			const isTemplateMissing = !foundTemplate;
			if (isTemplateMissing) {
				const notFoundError = new ENotFound({
					message: APPLICATION_ERROR_MESSAGE.TEMPLATE_NOT_FOUND,
				});
				return yield* notFoundError;
			}
			return foundTemplate.id;
		}

		const hasExistingCv = !!existingCv;
		if (hasExistingCv) {
			return existingCv.templateId;
		}

		const activeTemplates = yield* cvTemplateRepo.listActive();
		const defaultTemplate = activeTemplates.find(
			(templateRow) => templateRow.isDefault,
		);
		const fallbackTemplate = activeTemplates[0];
		const selectedTemplate = defaultTemplate ?? fallbackTemplate;
		const hasNoActiveTemplate = !selectedTemplate;
		if (hasNoActiveTemplate) {
			const noTemplateError = new EBadRequest({
				message: APPLICATION_ERROR_MESSAGE.TEMPLATE_NONE_ACTIVE,
			});
			return yield* noTemplateError;
		}
		return selectedTemplate.id;
	});

export const applicationUpdateCv = Effect.fn("applicationUpdateCv")(function* (
	userId: string,
	input: TApplicationUpdateCvInput,
): Effect.fn.Return<
	TApplication,
	ENotFound | EBadRequest | EConflict | EDatabase,
	TApplicationRepoId | TCvTemplateRepoId
> {
	const applicationRepo = yield* ApplicationRepo;
	const existing = yield* applicationRepo.findByIdAndUserId(input.id, userId);
	const isMissing = !existing;
	if (isMissing) {
		const notFoundError = new ENotFound({
			message: APPLICATION_ERROR_MESSAGE.NOT_FOUND,
		});
		return yield* notFoundError;
	}

	const expectedVersion = input.version;
	const existingCv = existing.cv;
	const hasExpectedVersion = !!expectedVersion;
	const hasExistingCv = !!existingCv;
	const shouldCheckVersion = hasExpectedVersion && hasExistingCv;
	if (shouldCheckVersion) {
		const isVersionMismatch = existingCv.version !== expectedVersion;
		if (isVersionMismatch) {
			const conflictError = new EConflict({
				message: APPLICATION_ERROR_MESSAGE.VERSION_CONFLICT,
			});
			return yield* conflictError;
		}
	}

	const resolvedTemplateId = yield* resolveTemplateId(
		input.templateId,
		existingCv,
	);

	const savedCv = yield* applicationRepo.upsertCv({
		applicationId: existing.id,
		userId,
		templateId: resolvedTemplateId,
		content: input.content,
		texFilePath: existingCv?.texFilePath ?? null,
		pdfFilePath: existingCv?.pdfFilePath ?? null,
		status: existingCv?.status ?? APPLICATION_CV_STATUS.PENDING,
		errorMessage: null,
	});

	const refreshed = yield* applicationRepo.findByIdAndUserId(
		existing.id,
		userId,
	);
	const finalRecord = refreshed ?? { ...existing, cv: savedCv };
	return toApplicationDto(finalRecord);
});
