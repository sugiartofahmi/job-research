import { creditTransactionSchema, type TCreditTransaction } from "@app/schemas";
import type { TCreditTransactionRow } from "#/credit/domain/credit.ts";

export const toCreditTransactionDto = (
	row: TCreditTransactionRow,
): TCreditTransaction => {
	const createdAtIso = row.createdAt.toISOString();
	const payload = {
		id: row.id,
		userId: row.userId,
		type: row.type,
		category: row.category,
		amount: row.amount,
		balanceAfter: row.balanceAfter,
		referenceType: row.referenceType,
		referenceId: row.referenceId,
		createdAt: createdAtIso,
	};
	return creditTransactionSchema.parse(payload);
};
