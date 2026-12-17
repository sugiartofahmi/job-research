export const ACTIVITY_RESOURCE_TYPE = {
	USER: "user",
	ROLE: "role",
	SESSION: "session",
} as const;

export type TActivityResourceType =
	(typeof ACTIVITY_RESOURCE_TYPE)[keyof typeof ACTIVITY_RESOURCE_TYPE];

export const ACTIVITY_ACTION = {
	USER_CREATE: "user.create",
	USER_UPDATE: "user.update",
	USER_DELETE: "user.delete",
	USER_PASSWORD_RESET: "user.password_reset",
	USER_INVITE: "user.invite",
	USER_DEACTIVATE: "user.deactivate",
	USER_REACTIVATE: "user.reactivate",
	USER_TWO_FACTOR_ENABLE: "user.two_factor_enable",
	USER_TWO_FACTOR_DISABLE: "user.two_factor_disable",
	USER_TWO_FACTOR_RESET: "user.two_factor_reset",
	ROLE_CREATE: "role.create",
	ROLE_UPDATE: "role.update",
	ROLE_DELETE: "role.delete",
	USER_SIGN_UP: "user.sign_up",
	USER_EMAIL_VERIFY: "user.email_verify",
	USER_PROFILE_UPDATE: "user.profile_update",
	USER_PASSWORD_CHANGE: "user.password_change",
	USER_PASSWORD_RECOVER: "user.password_recover",
	SESSION_CREATE: "session.create",
	SESSION_DELETE: "session.delete",
	SESSION_FAIL: "session.fail",
	SESSION_REVOKE: "session.revoke",
} as const;

export type TActivityAction =
	(typeof ACTIVITY_ACTION)[keyof typeof ACTIVITY_ACTION];
