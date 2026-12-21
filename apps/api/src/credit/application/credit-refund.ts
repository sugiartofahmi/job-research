import {
	CREDIT_TRANSACTION_CATEGORY,
	CREDIT_TRANSACTION_TYPE,
	type TCreditBalance,
	type TCreditReferenceType,
} from "@app/schemas";
import { Effect } from "effect";
import {
	CreditRepo,
	type TCreditRepoId,
	type TCreditTransactionInsertInput,
} from "#/credit/domain/credit.ts";
import { logger } from "#/platform/observability/logger.ts";
import {
	EBadRequest,
	type EConflict,
	type EDatabase,
	ENotFound,
} from "#/shared/errors.ts";

export type TCreditRefundInput = {
	readonly userId: string;
	readonly amount: number;
	readonly referenceType?: TCreditReferenceType;
	readonly referenceId?: string;
	readonly createdBy?: string;
};

export const creditRefund = Effect.fn("creditRefund")(function* (
	input: TCreditRefundInput,
): Effect.fn.Return<
	TCreditBalance,
	EBadRequest | ENotFound | EConflict | EDatabase,
	TCreditRepoId
> {
	const isNotInteger = !Number.isInteger(input.amount);
	const isNonPositive = input.amount <= 0;
	const isInvalidAmount = isNotInteger || isNonPositive;
	if (isInvalidAmount) {
		const invalidAmountError = new EBadRequest({
			message: "Amount must be a positive integer",
		});
		return yield* invalidAmountError;
	}

	const creditRepo = yield* CreditRepo;
	const updatedAccount = yield* creditRepo.applyBalanceDelta(
		input.userId,
		input.amount,
	);
	const isAccountMissing = !updatedAccount;
	if (isAccountMissing) {
		const notFoundError = new ENotFound({
			message: "Credit account not found",
		});
		return yield* notFoundError;
	}

	const transactionInput: TCreditTransactionInsertInput = {
		creditId: updatedAccount.id,
		userId: input.userId,
		type: CREDIT_TRANSACTION_TYPE.CREDIT,
		amount: input.amount,
		balanceAfter: updatedAccount.balance,
		category: CREDIT_TRANSACTION_CATEGORY.REFUND,
		referenceType: input.referenceType ?? null,
		referenceId: input.referenceId ?? null,
		createdBy: input.createdBy ?? null,
	};

	const insertEffect = creditRepo.insertTransaction(transactionInput);
	yield* insertEffect.pipe(
		Effect.catch((insertError) =>
			Effect.gen(function* () {
				const rollbackEffect = creditRepo.applyBalanceDelta(
					input.userId,
					-input.amount,
				);
				yield* rollbackEffect.pipe(
					Effect.catch((compensationCause) => {
						const logMeta = {
							err: compensationCause,
							userId: input.userId,
							amount: input.amount,
						};
						logger.error(logMeta, "credit.refund.compensation_failed");
						return Effect.succeed(null);
					}),
				);
				return yield* Effect.fail(insertError);
			}),
		),
	);

	return { balance: updatedAccount.balance };
});
