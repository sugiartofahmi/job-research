import type {
	TJobSearchFilters,
	TJobSearchListInput,
	TJobSearchResultItem,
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
};

export type TJobSearchInsertInput = {
	readonly id: string;
	readonly userId: string;
	readonly query: string;
	readonly location: string | null;
	readonly filters: TJobSearchFilters;
	readonly results: readonly TJobSearchResultItem[];
	readonly resultCount: number;
};

export type TJobSearchRepo = {
	readonly insert: (
		input: TJobSearchInsertInput,
	) => Effect.Effect<TJobSearchRecord, EDatabase>;
	readonly findByIdForUser: (
		id: string,
		userId: string,
	) => Effect.Effect<TJobSearchRecord | null, EDatabase>;
	readonly listByUser: (
		userId: string,
		pagination: TJobSearchListInput,
	) => Effect.Effect<TRowPage<TJobSearchRecord>, EDatabase>;
};

export type TJobSearchRepoId = TServiceId<typeof REPO_TAG.JOB_SEARCH>;

export const JobSearchRepo = Context.Service<TJobSearchRepoId, TJobSearchRepo>(
	REPO_TAG.JOB_SEARCH,
);
