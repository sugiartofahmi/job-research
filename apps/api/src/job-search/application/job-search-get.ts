import type { TJobSearch, TJobSearchIdInput } from "@app/schemas";
import { Effect } from "effect";
import { toJobSearchDto } from "#/job-search/application/to-job-search-dto.ts";
import {
	JobSearchRepo,
	type TJobSearchRepoId,
} from "#/job-search/domain/job-search.ts";
import { type EDatabase, ENotFound } from "#/shared/errors.ts";

export const jobSearchGet = Effect.fn("jobSearchGet")(function* (
	userId: string,
	input: TJobSearchIdInput,
): Effect.fn.Return<TJobSearch, ENotFound | EDatabase, TJobSearchRepoId> {
	const jobSearchRepo = yield* JobSearchRepo;
	const record = yield* jobSearchRepo.findByIdForUser(input.id, userId);
	const isRecordMissing = !record;
	if (isRecordMissing) {
		const notFoundError = new ENotFound({
			message: "Job search not found",
		});
		return yield* notFoundError;
	}
	return toJobSearchDto(record);
});
