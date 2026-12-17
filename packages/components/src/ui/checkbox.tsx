import { Checkbox as CheckboxPrimitive } from "@kobalte/core/checkbox";
import { CheckIcon } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { CONTROL_OVERLAY_STYLE } from "../lib/control-overlay.ts";
import { cn } from "../lib/utils.ts";
import type { TToggleProps } from "./toggle-props.ts";

const Checkbox: Component<TToggleProps> = (props): JSX.Element => (
	<CheckboxPrimitive
		data-slot="checkbox"
		checked={props.checked}
		defaultChecked={props.defaultChecked}
		onChange={props.onChange}
		disabled={props.disabled}
		name={props.name}
		class={cn("peer relative size-4 shrink-0", props.class)}
	>
		<CheckboxPrimitive.Input
			id={props.id}
			tabindex={props.tabindex}
			aria-label={props["aria-label"]}
			aria-labelledby={props["aria-labelledby"]}
			aria-describedby={props["aria-describedby"]}
			aria-invalid={props["aria-invalid"]}
			onBlur={props.onBlur}
			class="peer/input cursor-pointer disabled:cursor-not-allowed"
			style={CONTROL_OVERLAY_STYLE}
		/>
		<CheckboxPrimitive.Control
			data-slot="checkbox-control"
			class="size-4 rounded-sm border border-input shadow-xs transition-shadow peer-focus-visible/input:border-ring peer-focus-visible/input:ring-[3px] peer-focus-visible/input:ring-ring/50 peer-aria-invalid/input:border-destructive peer-aria-invalid/input:ring-destructive/20 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground data-disabled:opacity-50 dark:bg-input/30 dark:peer-aria-invalid/input:ring-destructive/40 dark:data-checked:bg-primary"
		>
			<CheckboxPrimitive.Indicator
				data-slot="checkbox-indicator"
				class="grid place-content-center text-current transition-none"
			>
				<CheckIcon class="size-3.5" />
			</CheckboxPrimitive.Indicator>
		</CheckboxPrimitive.Control>
	</CheckboxPrimitive>
);

export { Checkbox };
