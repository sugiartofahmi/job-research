import type { JSX } from "@solidjs/web";
import { type Component, For, Show } from "solid-js";
import { MOTION_STAGGER } from "@app/components/motion/motion-tokens";
import { Stagger, StaggerItem } from "@app/components/motion/stagger";
import { Badge } from "@app/components/ui/badge";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@app/components/ui/card";
import {
	ACTIVITY_ACTION_LABEL,
	ACTIVITY_ENTITY_LABEL,
	DASHBOARD_MESSAGE,
} from "@app/messages";
import { Link } from "@tanstack/solid-router";
import { ArrowRight } from "@lucide/solid";
import type { TClientOutputs } from "#/libs/orpc/types.ts";
import { relativeTimeLabel } from "#/routes/_authenticated/dashboard/_utils/relative-time.ts";

type TActivity = TClientOutputs["activity"]["list"]["items"][number];

type TRecentActivityProps = {
	entries: readonly TActivity[];
};

export const RecentActivity: Component<TRecentActivityProps> = (
	props,
): JSX.Element => (
	<Card class="col-span-full border border-white/[0.08] bg-surface/85 backdrop-blur-xl lg:col-span-2">
		<CardHeader class="flex flex-row items-center justify-between">
			<CardTitle class="text-sm font-medium text-muted-foreground">
				{DASHBOARD_MESSAGE.RECENT_ACTIVITY}
			</CardTitle>
			<Link
				to="/activity"
				class="group/link inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
			>
				{DASHBOARD_MESSAGE.VIEW_ALL}
				<ArrowRight class="size-3 transition-transform group-hover/link:translate-x-0.5" />
			</Link>
		</CardHeader>
		<CardContent>
			<Show
				when={props.entries.length > 0}
				fallback={
					<p class="text-sm text-muted-foreground">
						{DASHBOARD_MESSAGE.RECENT_ACTIVITY_EMPTY}
					</p>
				}
			>
				<Stagger class="space-y-3" interval={MOTION_STAGGER.TIGHT}>
					<For each={props.entries} keyed={(entry): string => entry.id}>
						{(entry): JSX.Element => (
							<StaggerItem class="flex items-center justify-between gap-4">
								<div class="flex min-w-0 items-center gap-3">
									<div class="size-2 shrink-0 rounded-full bg-primary/60" />
									<div class="min-w-0">
										<p class="truncate text-sm">
											<span class="font-medium">{entry().actorEmail}</span>
											<span class="text-muted-foreground">
												{" "}
												{ACTIVITY_ENTITY_LABEL[entry().resourceType]}
											</span>
										</p>
									</div>
								</div>
								<div class="flex shrink-0 items-center gap-2">
									<Badge variant="outline" class="text-xs">
										{ACTIVITY_ACTION_LABEL[entry().action]}
									</Badge>
									<span class="text-xs text-muted-foreground">
										{relativeTimeLabel(entry().createdAt, new Date())}
									</span>
								</div>
							</StaggerItem>
						)}
					</For>
				</Stagger>
			</Show>
		</CardContent>
	</Card>
);
