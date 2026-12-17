import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { cn } from "@app/components/lib/utils";
import { BRAND_MARK } from "#/routes/_constants/brand.ts";

type TBrandMarkProps = {
	class?: string;
};

export const BrandMark: Component<TBrandMarkProps> = (props): JSX.Element => (
	<svg
		viewBox={BRAND_MARK.VIEW_BOX}
		aria-hidden="true"
		class={cn("aspect-square shrink-0 text-primary", props.class)}
	>
		<rect
			width={BRAND_MARK.SIZE}
			height={BRAND_MARK.SIZE}
			rx={BRAND_MARK.RADIUS}
			fill="currentColor"
		/>
		<path d={BRAND_MARK.LETTER_PATH} class="fill-primary-foreground" />
	</svg>
);
