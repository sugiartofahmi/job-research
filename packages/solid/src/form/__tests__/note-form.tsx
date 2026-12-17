import type { JSX } from "@solidjs/web";
import { fireEvent, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { z } from "zod";
import type { TSolidForm } from "../index.ts";

export const ISSUE = {
	TITLE: "Title is required",
	BODY: "Body is too short",
} as const;

export const schema = z.object({
	title: z.string().min(1, ISSUE.TITLE),
	body: z.string().min(3, ISSUE.BODY),
});

export type TValues = z.infer<typeof schema>;
type TName = keyof TValues;

export const EMPTY: TValues = { title: "", body: "" };

const firstMessage = (issues: readonly unknown[]): string | undefined =>
	z.object({ message: z.string() }).safeParse(issues[0]).data?.message;

export const TextField = (props: {
	form: TSolidForm<TValues>;
	name: TName;
}): JSX.Element => (
	<props.form.Field name={props.name}>
		{(field) => (
			<>
				<input
					aria-label={field().name}
					value={field().state.value}
					onInput={(event) => field().handleChange(event.currentTarget.value)}
					onBlur={() => field().handleBlur()}
				/>
				<em data-testid={`${props.name}-error`}>
					{firstMessage(field().state.meta.errors)}
				</em>
			</>
		)}
	</props.form.Field>
);

export const type = (name: TName, value: string): void => {
	fireEvent.input(screen.getByLabelText(name), { target: { value } });
	flush();
};

export const errorOf = (name: TName): string | null =>
	screen.getByTestId(`${name}-error`).textContent;
