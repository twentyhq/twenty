export const resolveWithinTimeout = async <TValue>({
  promise,
  timeoutMs,
  timeoutValue,
}: {
  promise: Promise<TValue>;
  timeoutMs: number;
  timeoutValue: TValue;
}): Promise<TValue> => {
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);
  const timedOut = new Promise<TValue>((resolve) =>
    timeoutController.signal.addEventListener('abort', () =>
      resolve(timeoutValue),
    ),
  );

  try {
    return await Promise.race([promise, timedOut]);
  } finally {
    clearTimeout(timeoutId);
  }
};
