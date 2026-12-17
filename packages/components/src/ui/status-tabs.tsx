import { A, O } from "@mobily/ts-belt";
import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { TClass } from "../lib/polymorphic.ts";
import { Badge } from "./badge.tsx";
import { Tabs, TabsList, TabsTrigger } from "./tabs.tsx";

export type TStatusTab<TValue extends string> = {
	value: TValue;
	label: string;
	count?: number;
};

type TStatusTabsProps<TValue extends string> = {
	tabs: readonly TStatusTab<TValue>[];
	value: TValue;
	onChange: (value: TValue) => void;
	label?: string;
	class?: TClass;
};

export const StatusTabs = <TValue extends string>(
	props: TStatusTabsProps<TValue>,
): JSX.Element => (
	<Tabs
		value={props.value}
		onChange={(next): void =>
			O.match(
				A.find(props.tabs, (tab) => tab.value === next),
				(tab): void => props.onChange(tab.value),
				(): void => undefined,
			)
		}
		class={props.class}
	>
		<TabsList aria-label={props.label}>
			<For each={props.tabs} keyed={(tab): TValue => tab.value}>
				{(tab): JSX.Element => (
					<TabsTrigger
						value={tab().value}
						class="data-selected:bg-background data-selected:shadow-sm"
					>
						{tab().label}{" "}
						<Show when={tab().count !== undefined}>
							<Badge
								variant={tab().value === props.value ? "default" : "outline"}
								class="min-w-5 justify-center px-1.5 tabular-nums"
							>
								{tab().count}
							</Badge>
						</Show>
					</TabsTrigger>
				)}
			</For>
		</TabsList>
	</Tabs>
);
