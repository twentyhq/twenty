// Hashing runs inside the upload completion request, which has to answer before the gateway timeout.
export const CONTENT_SHA256_DEADLINE_MS = 10 * 1000;
