import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Field } from "@app/components/ui/field";
import {
	Select,
	SelectContent,
	SelectTrigger,
} from "@app/components/ui/select";
import { USER_MESSAGE } from "@app/messages";
import type { TRoleOption } from "#/routes/_authenticated/users/_hooks/use-role-options.ts";

type TUserRoleFieldProps = {
	id: string;
	value: string;
	roleOptions: readonly TRoleOption[];
	errors: readonly unknown[];
	disabled?: boolean;
	hint?: string;
	onBlur: () => void;
	onChange: (value: string) => void;
};

export const UserRoleField: Component<TUserRoleFieldProps> = (
	props,
): JSX.Element => {
	return (
		<Field
			id={props.id}
			label={USER_MESSAGE.COLUMN_ROLE}
			info={props.hint}
			errors={props.errors}
		>
			{(control): JSX.Element => (
				<Select
					options={props.roleOptions}
					value={props.value}
					disabled={props.disabled}
					onChange={(value) => props.onChange(value)}
				>
					<SelectTrigger
						{...control}
						class="w-full"
						onBlur={() => props.onBlur()}
					/>
					<SelectContent />
				</Select>
			)}
		</Field>
	);
};
