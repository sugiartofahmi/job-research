import {
	CREDIT_INITIAL_BALANCE,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	CREDIT_TRANSACTION_TYPE,
	type TCreditBalance,
} from "@app/schemas";
import { Effect } from "effect";
import {
	CreditRepo,
	type TCreditAccountRow,
	type TCreditRepoId,
	type TCreditTransactionInsertInput,
} from "#/credit/domain/credit.ts";
import { ERROR_TAG } from "#/shared/error-tags.ts";
import type { EDatabase } from "#/shared/errors.ts";

export { CREDIT_INITIAL_BALANCE };

export const creditSignupBonus = Effect.fn("creditSignupBonus")(function* (
	userId: string,
): Effect.fn.Return<TCreditBalance, EDatabase, TCreditRepoId> {
	const creditRepo = yield* CreditRepo;
	const existingAccount = yield* creditRepo.findAccountByUserId(userId);
	const hasExistingAccount = !!existingAccount;
	if (hasExistingAccount) {
		return { balance: existingAccount.balance };
	}

	const createEffect = creditRepo.createAccount(userId, CREDIT_INITIAL_BALANCE);
	const createdOrConflict = yield* createEffect.pipe(
		Effect.map((account) => ({
			isCreated: true as const,
			account,
		})),
		Effect.catch((error) => {
			const isConflictError = error._tag === ERROR_TAG.CONFLICT;
			if (isConflictError) {
				return Effect.succeed({
					isCreated: false as const,
					account: null,
				});
			}
			return Effect.fail(error);
		}),
	);

	const isConflictResult = !createdOrConflict.isCreated;
	if (isConflictResult) {
		const racedAccount = yield* creditRepo.findAccountByUserId(userId);
		const hasRacedAccount = !!racedAccount;
		if (hasRacedAccount) {
			return { balance: racedAccount.balance };
		}
		return { balance: CREDIT_INITIAL_BALANCE };
	}

	const createdAccount: TCreditAccountRow = createdOrConflict.account;
	const transactionInput: TCreditTransactionInsertInput = {
		creditId: createdAccount.id,
		userId,
		type: CREDIT_TRANSACTION_TYPE.CREDIT,
		amount: CREDIT_INITIAL_BALANCE,
		balanceAfter: createdAccount.balance,
		category: CREDIT_TRANSACTION_CATEGORY.SIGNUP_BONUS,
		referenceType: CREDIT_REFERENCE_TYPE.USER,
		referenceId: userId,
		createdBy: userId,
	};

	const insertEffect = creditRepo.insertTransaction(transactionInput);
	yield* insertEffect.pipe(
		Effect.catch((error) => {
			const isConflictError = error._tag === ERROR_TAG.CONFLICT;
			if (isConflictError) {
				return Effect.void;
			}
			return Effect.fail(error);
		}),
	);

	return { balance: createdAccount.balance };
});
