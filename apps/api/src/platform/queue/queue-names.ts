export const QUEUE_NAME = {
	EXAMPLE: "example",
	APPLICATION_PROCESS: "application.process",
	JOB_SEARCH_PROCESS: "job-search.process",
} as const;

export type TQueueName = (typeof QUEUE_NAME)[keyof typeof QUEUE_NAME];
