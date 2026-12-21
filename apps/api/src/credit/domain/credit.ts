import type {
	TCreditReferenceType,
	TCreditTransactionCategory,
	TCreditTransactionType,
	TPagination,
} from "@app/schemas";
import { Context, type Effect } from "effect";
import type { TBaseRow } from "#/shared/base-row.ts";
import type { EConflict, EDatabase } from "#/shared/errors.ts";
import type { TRowPage } from "#/shared/pagination.ts";
import { REPO_TAG } from "#/shared/repo-tags.ts";
import type { TServiceId } from "#/shared/service-id.ts";

export type TCreditAccountRow = TBaseRow & {
	readonly userId: string;
	readonly balance: number;
};

export type TCreditTransactionRow = TBaseRow & {
	readonly creditId: string;
	readonly userId: string;
	readonly type: TCreditTransactionType;
	readonly amount: number;
	readonly balanceAfter: number;
	readonly category: TCreditTransactionCategory;
	readonly referenceType: TCreditReferenceType | null;
	readonly referenceId: string | null;
	readonly createdBy: string | null;
};

export type TCreditTransactionInsertInput = {
	readonly creditId: string;
	readonly userId: string;
	readonly type: TCreditTransactionType;
	readonly amount: number;
	readonly balanceAfter: number;
	readonly category: TCreditTransactionCategory;
	readonly referenceType: TCreditReferenceType | null;
	readonly referenceId: string | null;
	readonly createdBy: string | null;
};

export type TCreditRepo = {
	readonly findAccountByUserId: (
		userId: string,
	) => Effect.Effect<TCreditAccountRow | null, EDatabase>;
	readonly createAccount: (
		userId: string,
		balance: number,
	) => Effect.Effect<TCreditAccountRow, EDatabase | EConflict>;
	readonly applyBalanceDelta: (
		userId: string,
		delta: number,
	) => Effect.Effect<TCreditAccountRow | null, EDatabase>;
	readonly atomicDeductBalance: (
		userId: string,
		amount: number,
	) => Effect.Effect<TCreditAccountRow | null, EDatabase>;
	readonly atomicAddBalance: (
		userId: string,
		amount: number,
	) => Effect.Effect<TCreditAccountRow | null, EDatabase>;
	readonly insertTransaction: (
		input: TCreditTransactionInsertInput,
	) => Effect.Effect<TCreditTransactionRow, EDatabase | EConflict>;
	readonly listTransactionsByUserId: (
		userId: string,
		pagination: TPagination,
	) => Effect.Effect<TRowPage<TCreditTransactionRow>, EDatabase>;
};

export type TCreditRepoId = TServiceId<typeof REPO_TAG.CREDIT>;

export const CreditRepo = Context.Service<TCreditRepoId, TCreditRepo>(
	REPO_TAG.CREDIT,
);
