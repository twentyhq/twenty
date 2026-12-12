// The HTTP handler rejects an aborted request with AbortError, not the signal's TimeoutError.
export const isLambdaRequestTimeout = (
  error: unknown,
  abortSignal: AbortSignal,
): boolean =>
  abortSignal.aborted &&
  error instanceof Error &&
  (error.name === 'AbortError' || error.name === 'TimeoutError');
