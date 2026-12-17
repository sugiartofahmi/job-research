import { motion, Presence } from "@app/solid/motion";
import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { UI_MESSAGE } from "../lib/messages.ts";
import type { TClass } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";
import { MOTION_SWEEP } from "../motion/motion-tokens.ts";

type TProgressBarProps = {
	active: boolean;
	class?: TClass;
};

export const ProgressBar: Component<TProgressBarProps> = (
	props,
): JSX.Element => (
	<Presence>
		<Show when={props.active}>
			<motion.div
				role="progressbar"
				aria-label={UI_MESSAGE.LOADING}
				aria-busy="true"
				data-slot="progress-bar"
				class={cn(
					"pointer-events-none h-0.5 w-full overflow-hidden bg-primary/15",
					props.class,
				)}
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				exit={{ opacity: 0 }}
			>
				<motion.div
					class="h-full w-1/3 rounded-full bg-primary"
					initial={{ x: "-100%" }}
					animate={{ x: "300%" }}
					transition={MOTION_SWEEP}
				/>
			</motion.div>
		</Show>
	</Presence>
);
