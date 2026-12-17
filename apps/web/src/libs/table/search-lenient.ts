import { D } from "@mobily/ts-belt";
import type { SearchSchemaInput } from "@tanstack/solid-router";
import { match, P } from "ts-pattern";
import { z } from "zod";

const fieldAccepts = (
	shape: z.ZodRawShape,
	key: string,
	value: unknown,
): boolean =>
	match(D.get(shape, key))
		.with(P.nullish, (): boolean => false)
		.otherwise((field): boolean => z.safeParse(field, value).success);

const rejectedCleared = (
	shape: z.ZodRawShape,
	raw: Record<string, unknown>,
): Record<string, undefined> =>
	D.map(
		D.filterWithKey(
			raw,
			(key, value): boolean => key in shape && !fieldAccepts(shape, key, value),
		),
		(): undefined => undefined,
	);

export const searchLenient =
	<TSchema extends z.ZodObject>(schema: TSchema) =>
	(raw: z.input<TSchema> & SearchSchemaInput): z.output<TSchema> => ({
		...rejectedCleared(schema.shape, raw),
		...schema.parse(
			D.filterWithKey(raw, (key, value): boolean =>
				fieldAccepts(schema.shape, String(key), value),
			),
		),
	});
