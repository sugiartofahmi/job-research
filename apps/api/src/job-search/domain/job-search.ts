import type {
	TJobSearchFilters,
	TJobSearchListInput,
	TJobSearchResultItem,
	TJobSearchStatus,
} from "@app/schemas";
import { Context, type Effect } from "effect";
import type { TBaseRow } from "#/shared/base-row.ts";
import type { EDatabase } from "#/shared/errors.ts";
import type { TRowPage } from "#/shared/pagination.ts";
import { REPO_TAG } from "#/shared/repo-tags.ts";
import type { TServiceId } from "#/shared/service-id.ts";

export type TJobSearchRecord = TBaseRow & {
	readonly userId: string;
	readonly query: string;
	readonly location: string | null;
	readonly filters: TJobSearchFilters;
	readonly results: readonly TJobSearchResultItem[];
	readonly resultCount: number;
	readonly status: TJobSearchStatus;
	readonly errorMessage: string | null;
};

export type TJobSearchInsertInput = {
	readonly id: string;
	readonly userId: string;
	readonly query: string;
	readonly location: string | null;
	readonly filters: TJobSearchFilters;
	readonly results: readonly TJobSearchResultItem[];
	readonly resultCount: number;
	readonly status: TJobSearchStatus;
	readonly errorMessage: string | null;
};

export type TJobSearchMarkCompletedInput = {
	readonly id: string;
	readonly results: readonly TJobSearchResultItem[];
	readonly resultCount: number;
};

export type TJobSearchMarkFailedInput = {
	readonly id: string;
	readonly errorMessage: string;
};

export type TJobSearchFindByStatusAndUpdatedBeforeInput = {
	readonly status: TJobSearchStatus;
	readonly cutoff: Date;
};

export type TJobSearchRepo = {
	readonly insert: (
		input: TJobSearchInsertInput,
	) => Effect.Effect<TJobSearchRecord, EDatabase>;
	readonly findById: (
		id: string,
	) => Effect.Effect<TJobSearchRecord | null, EDatabase>;
	readonly findByIdForUser: (
		id: string,
		userId: string,
	) => Effect.Effect<TJobSearchRecord | null, EDatabase>;
	readonly listByUser: (
		userId: string,
		pagination: TJobSearchListInput,
	) => Effect.Effect<TRowPage<TJobSearchRecord>, EDatabase>;
	readonly markProcessing: (
		id: string,
	) => Effect.Effect<TJobSearchRecord | null, EDatabase>;
	readonly markCompleted: (
		input: TJobSearchMarkCompletedInput,
	) => Effect.Effect<TJobSearchRecord | null, EDatabase>;
	readonly markFailed: (
		input: TJobSearchMarkFailedInput,
	) => Effect.Effect<TJobSearchRecord | null, EDatabase>;
	readonly findByStatusAndUpdatedBefore: (
		input: TJobSearchFindByStatusAndUpdatedBeforeInput,
	) => Effect.Effect<readonly TJobSearchRecord[], EDatabase>;
};

export type TJobSearchRepoId = TServiceId<typeof REPO_TAG.JOB_SEARCH>;

export const JobSearchRepo = Context.Service<TJobSearchRepoId, TJobSearchRepo>(
	REPO_TAG.JOB_SEARCH,
);
