import type { TClass } from "../lib/polymorphic.ts";

export type TToggleProps = {
	id?: string;
	name?: string;
	checked?: boolean;
	defaultChecked?: boolean;
	disabled?: boolean;
	tabindex?: number;
	"aria-label"?: string;
	"aria-labelledby"?: string;
	"aria-describedby"?: string;
	"aria-invalid"?: "true" | "false";
	onBlur?: (event: FocusEvent) => void;
	onChange?: (checked: boolean) => void;
	class?: TClass;
};
