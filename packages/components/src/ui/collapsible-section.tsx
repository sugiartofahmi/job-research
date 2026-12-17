import { ChevronDown } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { type Component, createUniqueId, Show } from "solid-js";
import type { TClass } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "./collapsible.tsx";

type TCollapsibleSectionProps = {
	title: JSX.Element;
	description?: JSX.Element;
	defaultOpen?: boolean;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	class?: TClass;
	children: JSX.Element;
};

export const CollapsibleSection: Component<TCollapsibleSectionProps> = (
	props,
): JSX.Element => {
	const titleId = createUniqueId();

	return (
		<section
			aria-labelledby={titleId}
			class={cn("rounded-lg border border-border", props.class)}
		>
			<Collapsible
				defaultOpen={props.defaultOpen}
				open={props.open}
				onOpenChange={props.onOpenChange}
				class="group/section"
			>
				<CollapsibleTrigger class="flex w-full cursor-pointer items-center justify-between gap-4 rounded-lg px-4 py-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
					<span class="flex flex-col gap-0.5">
						<span id={titleId} class="text-sm font-medium">
							{props.title}
						</span>
						<Show when={props.description}>
							<span class="text-xs text-muted-foreground">
								{props.description}
							</span>
						</Show>
					</span>
					<ChevronDown
						aria-hidden="true"
						class="size-4 shrink-0 text-muted-foreground transition-transform group-data-expanded/section:rotate-180"
					/>
				</CollapsibleTrigger>
				<CollapsibleContent class="px-4 pb-4">
					{props.children}
				</CollapsibleContent>
			</Collapsible>
		</section>
	);
};
