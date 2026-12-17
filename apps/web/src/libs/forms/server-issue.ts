export type TServerIssue = {
	message: string;
};

export const serverIssues = (
	message: string | null,
): readonly TServerIssue[] => (message === null ? [] : [{ message }]);
