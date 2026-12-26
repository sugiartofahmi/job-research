import { Guard } from "@app/components/guard/guard";
import { Button } from "@app/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@app/components/ui/card";
import { DASHBOARD_MESSAGE } from "@app/messages";
import { Plus } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { Link } from "@tanstack/solid-router";
import { type Component, For } from "solid-js";
import { DASHBOARD_ACTIONS } from "#/routes/_authenticated/dashboard/_constants/widgets.ts";

export const QuickActions: Component = (): JSX.Element => (
	<Card class="border border-white/[0.08] bg-surface/85 backdrop-blur-xl">
		<CardHeader class="pb-2">
			<CardTitle class="text-sm font-medium text-muted-foreground">
				{DASHBOARD_MESSAGE.QUICK_ACTIONS}
			</CardTitle>
		</CardHeader>
		<CardContent class="flex flex-col gap-2">
			<For each={DASHBOARD_ACTIONS}>
				{(action): JSX.Element => (
					<Guard permissions={action.permissions}>
						<Button
							as={Link}
							to={action.to}
							variant="outline"
							size="sm"
							class="justify-start"
						>
							<Plus class="size-4" />
							{action.label}
						</Button>
					</Guard>
				)}
			</For>
		</CardContent>
	</Card>
);
