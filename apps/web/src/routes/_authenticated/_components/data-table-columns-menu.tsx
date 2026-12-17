import { Button } from "@app/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "@app/components/ui/dropdown-menu";
import { TABLE_MESSAGE } from "@app/messages";
import { Settings2 } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { type Component, For } from "solid-js";

export type TColumnToggle = {
	id: string;
	label: string;
	visible: boolean;
	toggle: () => void;
};

type TDataTableColumnsMenuProps = {
	columns: readonly TColumnToggle[];
};

export const DataTableColumnsMenu: Component<TDataTableColumnsMenuProps> = (
	props,
): JSX.Element => (
	<DropdownMenu placement="bottom-end">
		<DropdownMenuTrigger
			as={Button}
			variant="outline"
			size="sm"
			class="ml-auto"
		>
			<Settings2 />
			{TABLE_MESSAGE.COLUMNS}
		</DropdownMenuTrigger>
		<DropdownMenuContent>
			<For each={props.columns} keyed={(column): string => column.id}>
				{(column): JSX.Element => (
					<DropdownMenuCheckboxItem
						checked={column().visible}
						closeOnSelect={false}
						onChange={() => column().toggle()}
					>
						{column().label}
					</DropdownMenuCheckboxItem>
				)}
			</For>
		</DropdownMenuContent>
	</DropdownMenu>
);
