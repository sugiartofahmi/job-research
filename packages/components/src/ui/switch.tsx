import { Switch as SwitchPrimitive } from "@kobalte/core/switch";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { CONTROL_OVERLAY_STYLE } from "../lib/control-overlay.ts";
import { cn } from "../lib/utils.ts";
import type { TToggleProps } from "./toggle-props.ts";

const Switch: Component<TToggleProps> = (props): JSX.Element => (
	<SwitchPrimitive
		data-slot="switch"
		checked={props.checked}
		defaultChecked={props.defaultChecked}
		onChange={props.onChange}
		disabled={props.disabled}
		name={props.name}
		class={cn("peer relative h-5 w-9 shrink-0", props.class)}
	>
		<SwitchPrimitive.Input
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
		<SwitchPrimitive.Control
			data-slot="switch-control"
			class="inline-flex h-5 w-9 items-center rounded-full border border-transparent bg-input shadow-xs transition-all peer-focus-visible/input:border-ring peer-focus-visible/input:ring-[3px] peer-focus-visible/input:ring-ring/50 data-checked:bg-primary data-disabled:opacity-50 dark:bg-input/80 dark:data-checked:bg-primary"
		>
			<SwitchPrimitive.Thumb
				data-slot="switch-thumb"
				class="pointer-events-none block size-4 rounded-full bg-background ring-0 transition-transform data-checked:translate-x-4 dark:bg-foreground dark:data-checked:bg-primary-foreground"
			/>
		</SwitchPrimitive.Control>
	</SwitchPrimitive>
);

export { Switch };
