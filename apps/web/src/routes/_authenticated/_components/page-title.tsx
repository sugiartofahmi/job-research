import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { cn } from "@app/components/lib/utils";
import { InfoTooltip } from "@app/components/ui/info-tooltip";

type TPageTitleProps = {
	info?: JSX.Element;
	class?: string;
	children: JSX.Element;
};

export const PageTitle: Component<TPageTitleProps> = (props): JSX.Element => (
	<div class="flex items-center gap-2">
		<h1 class={cn("text-xl font-semibold", props.class)}>{props.children}</h1>
		<Show when={props.info}>
			<InfoTooltip content={props.info} />
		</Show>
	</div>
);
