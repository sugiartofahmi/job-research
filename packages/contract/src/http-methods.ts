export const HTTP_METHOD = {
	GET: "GET",
	POST: "POST",
	PUT: "PUT",
	PATCH: "PATCH",
	DELETE: "DELETE",
} as const;
export type THttpMethod = (typeof HTTP_METHOD)[keyof typeof HTTP_METHOD];
