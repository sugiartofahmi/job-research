import { FadeIn } from "@app/components/motion/fade-in";
import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { usePageTransitionKey } from "#/routes/_hooks/use-page-transition-key.ts";

type TPageTransitionProps = {
	children: JSX.Element;
};

export const PageTransition: Component<TPageTransitionProps> = (
	props,
): JSX.Element => {
	const transitionKey = usePageTransitionKey();

	return (
		<Show when={transitionKey()} keyed>
			{(_key): JSX.Element => <FadeIn>{props.children}</FadeIn>}
		</Show>
	);
};
