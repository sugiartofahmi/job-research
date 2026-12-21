import type { TJobSearchList, TJobSearchListInput } from "@app/schemas";
import { A } from "@mobily/ts-belt";
import { Effect } from "effect";
import { toJobSearchDto } from "#/job-search/application/to-job-search-dto.ts";
import {
	JobSearchRepo,
	type TJobSearchRepoId,
} from "#/job-search/domain/job-search.ts";
import type { EDatabase } from "#/shared/errors.ts";

export const jobSearchList = Effect.fn("jobSearchList")(function* (
	userId: string,
	input: TJobSearchListInput,
): Effect.fn.Return<TJobSearchList, EDatabase, TJobSearchRepoId> {
	const jobSearchRepo = yield* JobSearchRepo;
	const pageResult = yield* jobSearchRepo.listByUser(userId, input);
	const mappedItems = A.map(pageResult.items, toJobSearchDto);
	return {
		items: mappedItems,
		total: pageResult.total,
		page: input.page,
		pageSize: input.pageSize,
	};
});
