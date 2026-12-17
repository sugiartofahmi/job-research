import { Info } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { useTapOpen } from "../hooks/use-tap-open.ts";
import { UI_MESSAGE } from "../lib/messages.ts";
import type { TClass } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.tsx";

type TInfoTooltipProps = {
	content: JSX.Element;
	label?: string;
	class?: TClass;
};

export const InfoTooltip: Component<TInfoTooltipProps> = (
	props,
): JSX.Element => {
	const tap = useTapOpen();

	return (
		<Tooltip open={tap.open()} onOpenChange={tap.onOpenChange}>
			<TooltipTrigger
				type="button"
				aria-label={props.label ?? UI_MESSAGE.MORE_INFO}
				onClick={tap.onClick}
				class={cn(
					"inline-flex size-4 cursor-help items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
					props.class,
				)}
			>
				<Info class="size-3.5" aria-hidden="true" />
			</TooltipTrigger>
			<TooltipContent class="max-w-xs">{props.content}</TooltipContent>
		</Tooltip>
	);
};
