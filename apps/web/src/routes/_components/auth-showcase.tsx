import {
	MOTION_FLOAT,
	MOTION_SPRING_SOFT,
} from "@app/components/motion/motion-tokens";
import { APP_MESSAGE } from "@app/messages";
import { motion } from "@app/solid/motion";
import type { JSX } from "@solidjs/web";
import { type Component, For } from "solid-js";
import { BrandMark } from "#/routes/_components/brand-mark.tsx";
import { SHOWCASE_ORBS } from "#/routes/_constants/showcase.ts";

export const AuthShowcase: Component = (): JSX.Element => (
	<div class="relative hidden overflow-hidden bg-muted lg:block">
		<For each={SHOWCASE_ORBS}>
			{(orb): JSX.Element => (
				<motion.div
					aria-hidden="true"
					class={orb.class}
					animate={{ x: [...orb.drift], y: [...orb.rise], scale: [1, 1.15, 1] }}
					transition={{ ...MOTION_FLOAT, delay: orb.delay }}
				/>
			)}
		</For>
		<div class="absolute inset-0 flex flex-col items-center justify-center gap-6 p-10 text-center">
			<motion.div
				initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
				animate={{ opacity: 1, scale: 1, rotate: 0 }}
				transition={MOTION_SPRING_SOFT}
			>
				<motion.div
					animate={{ y: [0, -14, 0], rotate: [0, 4, 0] }}
					transition={MOTION_FLOAT}
				>
					<BrandMark class="size-24 drop-shadow-xl" />
				</motion.div>
			</motion.div>
			<motion.div
				class="flex flex-col gap-2"
				initial={{ opacity: 0, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={MOTION_SPRING_SOFT}
			>
				<p class="text-3xl font-semibold tracking-tight">{APP_MESSAGE.NAME}</p>
				<p class="max-w-xs text-sm text-muted-foreground">
					{APP_MESSAGE.TAGLINE}
				</p>
			</motion.div>
		</div>
	</div>
);
