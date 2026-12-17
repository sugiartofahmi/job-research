import type { JSX } from "@solidjs/web";
import { type Component, children, onSettled } from "solid-js";
import { PresenceContext } from "./motion-context.ts";
import { usePresence } from "./use-presence.ts";

type TPresenceProps = {
	children: JSX.Element;
	initial?: boolean;
	reflow?: boolean;
};

type TPresenceListProps = {
	children: JSX.Element;
	reflow: boolean;
};

const PresenceList: Component<TPresenceListProps> = (props): JSX.Element => {
	const resolved = children(() => props.children);
	const rendered = usePresence(
		() => resolved.toArray(),
		() => props.reflow,
	);

	return <>{rendered()}</>;
};

export const Presence: Component<TPresenceProps> = (props): JSX.Element => {
	let settled = false;
	onSettled((): void => {
		settled = true;
	});

	return (
		<PresenceContext
			value={{
				skipsInitial: (): boolean => props.initial === false && !settled,
			}}
		>
			<PresenceList reflow={props.reflow ?? false}>
				{props.children}
			</PresenceList>
		</PresenceContext>
	);
};
