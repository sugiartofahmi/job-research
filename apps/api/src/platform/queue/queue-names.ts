export const QUEUE_NAME = {
	EXAMPLE: "example",
	APPLICATION_PROCESS: "application.process",
} as const;

export type TQueueName = (typeof QUEUE_NAME)[keyof typeof QUEUE_NAME];
