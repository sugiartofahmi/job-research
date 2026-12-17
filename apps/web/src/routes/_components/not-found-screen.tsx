import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Stagger, StaggerItem } from "@app/components/motion/stagger";
import { Button } from "@app/components/ui/button";
import { ERROR_MESSAGE } from "@app/messages";
import { Link } from "@tanstack/solid-router";

const NOT_FOUND_TITLE_ID = "not-found-title";

export const NotFoundScreen: Component = (): JSX.Element => (
	<section
		aria-labelledby={NOT_FOUND_TITLE_ID}
		class="flex min-h-dvh flex-col items-center justify-center p-6 text-center"
	>
		<Stagger class="flex flex-col items-center gap-4">
			<StaggerItem>
				<h1 id={NOT_FOUND_TITLE_ID} class="text-2xl font-bold uppercase">
					{ERROR_MESSAGE.NOT_FOUND_TITLE}
				</h1>
			</StaggerItem>
			<StaggerItem>
				<p class="max-w-prose text-sm font-light text-muted-foreground">
					{ERROR_MESSAGE.NOT_FOUND_BODY}
				</p>
			</StaggerItem>
			<StaggerItem>
				<Button as={Link} to="/">
					{ERROR_MESSAGE.GO_HOME}
				</Button>
			</StaggerItem>
		</Stagger>
	</section>
);
