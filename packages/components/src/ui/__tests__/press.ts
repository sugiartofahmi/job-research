import { fireEvent } from "@solidjs/testing-library";
import { flush } from "solid-js";

const PRIMARY_MOUSE = { button: 0, pointerType: "mouse" } as const;

export const press = (element: Element): void => {
	fireEvent.pointerDown(element, PRIMARY_MOUSE);
	fireEvent.pointerUp(element, PRIMARY_MOUSE);
	fireEvent.click(element);
	flush();
};
