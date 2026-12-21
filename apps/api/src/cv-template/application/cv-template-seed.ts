import { CV_TEMPLATE_KEY, type TCvTemplate } from "@app/schemas";
import { Effect } from "effect";
import { toCvTemplateDto } from "#/cv-template/application/to-cv-template-dto.ts";
import {
	CvTemplateRepo,
	type TCvTemplateRepoId,
} from "#/cv-template/domain/cv-template.ts";
import { ERROR_TAG } from "#/shared/error-tags.ts";
import { type EDatabase, ENotFound } from "#/shared/errors.ts";

const DEFAULT_TEMPLATE_NAME = "General ATS";
const DEFAULT_TEMPLATE_DESCRIPTION = "Standard ATS-friendly resume template";

export const cvTemplateEnsureDefault = Effect.fn("cvTemplateEnsureDefault")(
	function* (): Effect.fn.Return<
		TCvTemplate,
		ENotFound | EDatabase,
		TCvTemplateRepoId
	> {
		const cvTemplateRepo = yield* CvTemplateRepo;
		const existing = yield* cvTemplateRepo.findByKey(
			CV_TEMPLATE_KEY.GENERAL_ATS,
		);
		const hasExisting = !!existing;
		if (hasExisting) {
			return toCvTemplateDto(existing);
		}

		const createEffect = cvTemplateRepo.create({
			key: CV_TEMPLATE_KEY.GENERAL_ATS,
			name: DEFAULT_TEMPLATE_NAME,
			description: DEFAULT_TEMPLATE_DESCRIPTION,
			thumbnailFilePath: null,
			isActive: true,
			isDefault: true,
		});

		const createdOrConflict = yield* createEffect.pipe(
			Effect.map((row) => ({
				isCreated: true as const,
				row,
			})),
			Effect.catch((error) => {
				const isConflictError = error._tag === ERROR_TAG.CONFLICT;
				if (isConflictError) {
					return Effect.succeed({
						isCreated: false as const,
						row: null,
					});
				}
				return Effect.fail(error);
			}),
		);

		const isCreated = createdOrConflict.isCreated;
		if (isCreated) {
			return toCvTemplateDto(createdOrConflict.row);
		}

		const racedRow = yield* cvTemplateRepo.findByKey(
			CV_TEMPLATE_KEY.GENERAL_ATS,
		);
		const isRacedMissing = !racedRow;
		if (isRacedMissing) {
			const notFoundError = new ENotFound({
				message: "Default CV template could not be ensured",
			});
			return yield* notFoundError;
		}

		return toCvTemplateDto(racedRow);
	},
);
