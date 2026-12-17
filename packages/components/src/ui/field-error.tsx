import { motion, Presence } from "@app/solid/motion";
import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { match, P } from "ts-pattern";
import { MOTION_DURATION } from "../motion/motion-tokens.ts";

type TErrorMap = Partial<Record<string, unknown>>;

export type TFieldErrorSource = {
	errors?: ReadonlyArray<unknown>;
	errorMap?: TErrorMap;
};

type TFieldErrorProps = TFieldErrorSource & {
	id?: string;
};

const firstIssue = (value: unknown): unknown =>
	match(value)
		.with(P.array(), (issues) => issues[0])
		.otherwise(() => undefined);

const resolve = (props: TFieldErrorSource): unknown =>
	match(props.errorMap)
		.with(P.nullish, () => firstIssue(props.errors))
		.otherwise((errorMap) =>
			match(firstIssue(errorMap.onBlur))
				.with(P.nullish, () => firstIssue(errorMap.onSubmit))
				.otherwise((issue) => issue),
		);

export const hasFieldError = (errorMap: TErrorMap): boolean =>
	firstIssue(errorMap.onBlur) !== undefined ||
	firstIssue(errorMap.onSubmit) !== undefined;

const issueMessage = (issue: unknown): string | undefined =>
	match(issue)
		.with({ message: P.string }, (found) => found.message)
		.otherwise(() => undefined);

export const fieldErrorMessage = (
	source: TFieldErrorSource,
): string | undefined => issueMessage(resolve(source));

export const FieldError: Component<TFieldErrorProps> = (props): JSX.Element => (
	<Presence initial={false}>
		<Show when={fieldErrorMessage(props)} keyed>
			{(message): JSX.Element => (
				<motion.p
					id={props.id}
					role="alert"
					class="text-xs text-destructive"
					initial={{ opacity: 0, y: -4, x: -2 }}
					animate={{ opacity: 1, y: 0, x: [0, -3, 3, -2, 0] }}
					exit={{ opacity: 0, y: -4 }}
					transition={{ duration: MOTION_DURATION.BASE }}
				>
					{message}
				</motion.p>
			)}
		</Show>
	</Presence>
);
