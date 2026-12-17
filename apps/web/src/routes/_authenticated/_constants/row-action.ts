import type { TPermission } from "@app/permissions";
import type { LucideIcon } from "@lucide/solid";

export const ROW_ACTION = {
	VIEW: "view",
	EDIT: "edit",
	DEACTIVATE: "deactivate",
	REACTIVATE: "reactivate",
	DELETE: "delete",
} as const;

export type TRowActionId = (typeof ROW_ACTION)[keyof typeof ROW_ACTION];

export type TRowAction = {
	id: TRowActionId;
	label: string;
	icon: LucideIcon;
	permissions: readonly TPermission[];
	available?: boolean;
	disabled?: boolean;
	pending?: boolean;
	destructive?: boolean;
	onSelect: () => void;
};
