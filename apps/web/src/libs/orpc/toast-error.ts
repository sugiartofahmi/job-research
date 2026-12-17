import { toast } from "solid-sonner";

export const toastError = (error: Error): void => {
	toast.error(error.message);
};
