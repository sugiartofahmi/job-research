import { Dynamic, type JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { MOTION_GLIDE } from "@app/components/motion/motion-tokens";
import { TabsTrigger } from "@app/components/ui/tabs";
import type { LucideIcon } from "@lucide/solid";
import { motion } from "@app/solid/motion";
import {
	ACCOUNT_TAB_INDICATOR_ID,
	type TAccountTab,
} from "#/routes/_authenticated/account/_constants/account-tab.ts";

type TAccountTabTriggerProps = {
	value: TAccountTab;
	active: TAccountTab;
	label: string;
	icon: LucideIcon;
};

export const AccountTabTrigger: Component<TAccountTabTriggerProps> = (
	props,
): JSX.Element => (
	<TabsTrigger value={props.value}>
		<Show when={props.active === props.value}>
			<motion.span
				layoutId={ACCOUNT_TAB_INDICATOR_ID}
				class="absolute inset-0 rounded-md bg-background shadow-sm"
				transition={MOTION_GLIDE}
			/>
		</Show>
		<span class="relative z-10 flex items-center gap-1.5">
			<Dynamic component={props.icon} />
			{props.label}
		</span>
	</TabsTrigger>
);
