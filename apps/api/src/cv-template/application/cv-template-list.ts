import type { TCvTemplateList } from "@app/schemas";
import { A } from "@mobily/ts-belt";
import { Effect } from "effect";
import { toCvTemplateDto } from "#/cv-template/application/to-cv-template-dto.ts";
import {
	CvTemplateRepo,
	type TCvTemplateRepoId,
} from "#/cv-template/domain/cv-template.ts";
import type { EDatabase } from "#/shared/errors.ts";

export const cvTemplateList = Effect.fn("cvTemplateList")(
	function* (): Effect.fn.Return<
		TCvTemplateList,
		EDatabase,
		TCvTemplateRepoId
	> {
		const cvTemplateRepo = yield* CvTemplateRepo;
		const rows = yield* cvTemplateRepo.listAll();
		const mapped = A.map(rows, toCvTemplateDto);
		return [...mapped];
	},
);
