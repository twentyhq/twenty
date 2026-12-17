// Room for a cold start, so Lambda reports its own timeout before the server gives up on the call
export const ISOLATED_FUNCTION_LAMBDA_INVOKE_TIMEOUT_MARGIN_MS = 15_000;
