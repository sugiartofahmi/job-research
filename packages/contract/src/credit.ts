import {
	creditBalanceSchema,
	creditTransactionsInputSchema,
	creditTransactionsListSchema,
	creditAdjustInputSchema,
} from "@app/schemas";
import { oc } from "@orpc/contract";
import { HTTP_METHOD } from "./http-methods.ts";
import { ROUTE_PATH } from "./route-paths.ts";

export const creditContract = {
	balance: oc
		.route({ method: HTTP_METHOD.GET, path: ROUTE_PATH.CREDITS })
		.input(creditBalanceSchema.pick({}))
		.output(creditBalanceSchema),

	transactions: oc
		.route({ method: HTTP_METHOD.GET, path: ROUTE_PATH.CREDIT_TRANSACTIONS })
		.input(creditTransactionsInputSchema)
		.output(creditTransactionsListSchema),

	adjust: oc
		.route({ method: HTTP_METHOD.POST, path: ROUTE_PATH.CREDIT_ADJUST })
		.input(creditAdjustInputSchema)
		.output(creditBalanceSchema),
};
