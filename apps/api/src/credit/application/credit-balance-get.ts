import type { TCreditBalance } from "@app/schemas";
import { Effect } from "effect";
import { CreditRepo, type TCreditRepoId } from "#/credit/domain/credit.ts";
import type { EDatabase } from "#/shared/errors.ts";

export const creditBalanceGet = Effect.fn("creditBalanceGet")(function* (
	userId: string,
): Effect.fn.Return<TCreditBalance, EDatabase, TCreditRepoId> {
	const creditRepo = yield* CreditRepo;
	const account = yield* creditRepo.findAccountByUserId(userId);
	const isAccountMissing = !account;
	if (isAccountMissing) {
		return { balance: 0 };
	}

	return { balance: account.balance };
});
