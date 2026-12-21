import type {
	TCreditTransactionsInput,
	TCreditTransactionsList,
} from "@app/schemas";
import { A } from "@mobily/ts-belt";
import { Effect } from "effect";
import { toCreditTransactionDto } from "#/credit/application/to-credit-dto.ts";
import { CreditRepo, type TCreditRepoId } from "#/credit/domain/credit.ts";
import type { EDatabase } from "#/shared/errors.ts";

export const creditTransactionsList = Effect.fn("creditTransactionsList")(
	function* (
		userId: string,
		input: TCreditTransactionsInput,
	): Effect.fn.Return<TCreditTransactionsList, EDatabase, TCreditRepoId> {
		const creditRepo = yield* CreditRepo;
		const pageResult = yield* creditRepo.listTransactionsByUserId(
			userId,
			input,
		);
		const items = A.map(pageResult.items, toCreditTransactionDto);

		return {
			items,
			total: pageResult.total,
			page: input.page,
			pageSize: input.pageSize,
		};
	},
);
