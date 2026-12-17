import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { motion } from "@app/solid/motion";

type TEmptyStateProps = {
	message: string;
};

export const EmptyState: Component<TEmptyStateProps> = (props): JSX.Element => (
	<motion.output
		class="block text-sm text-muted-foreground"
		initial={{ opacity: 0, y: 4 }}
		animate={{ opacity: 1, y: 0 }}
	>
		{props.message}
	</motion.output>
);
