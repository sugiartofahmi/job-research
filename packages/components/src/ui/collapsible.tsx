import { Collapsible as CollapsiblePrimitive } from "@kobalte/core/collapsible";
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Component } from "solid-js";

const Collapsible: Component<
	ComponentProps<typeof CollapsiblePrimitive<"div">>
> = (props): JSX.Element => (
	<CollapsiblePrimitive data-slot="collapsible" {...props} />
);

const CollapsibleTrigger: Component<
	ComponentProps<typeof CollapsiblePrimitive.Trigger<"button">>
> = (props): JSX.Element => (
	<CollapsiblePrimitive.Trigger data-slot="collapsible-trigger" {...props} />
);

const CollapsibleContent: Component<
	ComponentProps<typeof CollapsiblePrimitive.Content<"div">>
> = (props): JSX.Element => (
	<CollapsiblePrimitive.Content data-slot="collapsible-content" {...props} />
);

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
