import { Guard } from "@app/components/guard/guard";
import { Stagger, StaggerItem } from "@app/components/motion/stagger";
import { CardSkeleton } from "@app/components/skeleton/card-grid-skeleton";
import { Dynamic, type JSX } from "@solidjs/web";
import { type Component, For, Loading } from "solid-js";
import { DASHBOARD_STATS } from "#/routes/_authenticated/dashboard/_constants/widgets.ts";

export const StatCards: Component = (): JSX.Element => (
	<Stagger class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
		<For each={DASHBOARD_STATS}>
			{(stat): JSX.Element => (
				<Guard permissions={stat.permissions}>
					<StaggerItem>
						<Loading fallback={<CardSkeleton />}>
							<Dynamic component={stat.component} />
						</Loading>
					</StaggerItem>
				</Guard>
			)}
		</For>
	</Stagger>
);
