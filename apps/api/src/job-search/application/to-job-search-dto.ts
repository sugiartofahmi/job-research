import { jobSearchSchema, type TJobSearch } from "@app/schemas";
import type { TJobSearchRecord } from "#/job-search/domain/job-search.ts";

export const toJobSearchDto = (record: TJobSearchRecord): TJobSearch => {
	const createdAtIso = record.createdAt.toISOString();
	const updatedAtIso = record.updatedAt.toISOString();
	const payload = {
		id: record.id,
		userId: record.userId,
		query: record.query,
		location: record.location,
		filters: record.filters,
		results: [...record.results],
		resultCount: record.resultCount,
		status: record.status,
		errorMessage: record.errorMessage,
		createdAt: createdAtIso,
		updatedAt: updatedAtIso,
	};
	return jobSearchSchema.parse(payload);
};
