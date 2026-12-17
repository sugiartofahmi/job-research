import { Button } from "@app/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@app/components/ui/dropdown-menu";
import { APP_MESSAGE } from "@app/messages";
import { MoreHorizontal } from "@lucide/solid";
import { A } from "@mobily/ts-belt";
import { Dynamic, type JSX } from "@solidjs/web";
import { type Component, For, Show } from "solid-js";
import type { TRowAction } from "#/routes/_authenticated/_constants/row-action.ts";
import { useVisibleRowActions } from "#/routes/_authenticated/_hooks/use-visible-row-actions.ts";

type TRowActionsMenuProps = {
	actions: readonly TRowAction[];
};

export const RowActionsMenu: Component<TRowActionsMenuProps> = (
	props,
): JSX.Element => {
	const visible = useVisibleRowActions(() => props.actions);

	return (
		<Show when={A.isNotEmpty(visible())}>
			<DropdownMenu placement="bottom-end">
				<DropdownMenuTrigger
					as={Button}
					variant="ghost"
					size="icon-sm"
					pending={A.some(visible(), (action) => action.pending === true)}
					aria-label={APP_MESSAGE.ROW_ACTIONS}
					class="data-expanded:bg-accent"
				>
					<MoreHorizontal />
				</DropdownMenuTrigger>
				<DropdownMenuContent class="w-40">
					<For each={visible()} keyed={(action): string => action.id}>
						{(action, index): JSX.Element => (
							<>
								<Show when={action().destructive && index() > 0}>
									<DropdownMenuSeparator />
								</Show>
								<DropdownMenuItem
									variant={action().destructive ? "destructive" : "default"}
									disabled={
										action().disabled === true || action().pending === true
									}
									onSelect={() => action().onSelect()}
								>
									<Dynamic component={action().icon} />
									{action().label}
								</DropdownMenuItem>
							</>
						)}
					</For>
				</DropdownMenuContent>
			</DropdownMenu>
		</Show>
	);
};
