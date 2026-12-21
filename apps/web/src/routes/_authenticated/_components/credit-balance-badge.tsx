import { Guard } from "@app/components/guard/guard";
import { Button } from "@app/components/ui/button";
import { NOT_SET } from "@app/format";
import { CREDIT_MESSAGE } from "@app/messages";
import { PERMISSION } from "@app/permissions";
import { Coins } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { useQuery } from "@tanstack/solid-query";
import { Link } from "@tanstack/solid-router";
import type { Component } from "solid-js";
import { creditBalanceOptions } from "#/routes/_authenticated/credits/_hooks/use-credits.ts";

const CreditBalanceLink: Component = (): JSX.Element => {
	const balanceOptions = creditBalanceOptions();
	const query = useQuery(() => balanceOptions);

	const displayBalance = (): string => {
		const isLoading = query.isPending;
		if (isLoading) {
			return "…";
		}
		const currentBalance = query.data?.balance;
		const hasBalance = currentBalance !== undefined;
		if (hasBalance) {
			return String(currentBalance);
		}
		return NOT_SET;
	};

	return (
		<Button as={Link} to="/credits" variant="outline" size="sm" class="gap-1.5">
			<Coins class="size-4 text-amber-500" />
			<span class="font-semibold tabular-nums">{displayBalance()}</span>
			<span class="text-muted-foreground">{CREDIT_MESSAGE.CREDITS_UNIT}</span>
		</Button>
	);
};

export const CreditBalanceBadge: Component = (): JSX.Element => (
	<Guard permissions={[PERMISSION.CREDIT_READ]}>
		<CreditBalanceLink />
	</Guard>
);
