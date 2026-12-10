const MAX_CAUSE_DEPTH = 3;
const MAX_CAUSE_DESCRIPTION_LENGTH = 500;

// AggregateError (ECONNREFUSED on a dual-stack host) has an empty message and keeps its reasons in errors.
const getNextCause = (error) =>
  error.cause ?? (Array.isArray(error.errors) ? error.errors[0] : undefined);

const describeCause = (cause) => {
  if (typeof cause !== 'object') {
    return String(cause);
  }

  const code =
    typeof cause.code === 'string' && cause.code !== ''
      ? ` [${cause.code}]`
      : '';
  const message =
    typeof cause.message === 'string' && cause.message !== ''
      ? `: ${cause.message}`
      : '';

  return `${String(cause.name ?? 'Error')}${code}${message}`;
};

// Runtimes only report name, message and stack, so fetch failures would read as a bare "fetch failed".
export const appendCausesToErrorMessage = (error) => {
  if (!(error instanceof Error)) {
    return error;
  }

  try {
    const causeDescriptions = [];
    let cause = getNextCause(error);

    while (
      cause !== undefined &&
      cause !== null &&
      causeDescriptions.length < MAX_CAUSE_DEPTH
    ) {
      causeDescriptions.push(
        describeCause(cause).slice(0, MAX_CAUSE_DESCRIPTION_LENGTH),
      );
      cause = typeof cause === 'object' ? getNextCause(cause) : undefined;
    }

    if (causeDescriptions.length > 0) {
      error.message = [error.message, ...causeDescriptions].join(
        '; caused by ',
      );
    }
  } catch {
    // A frozen error or a throwing getter keeps the original message.
  }

  return error;
};
