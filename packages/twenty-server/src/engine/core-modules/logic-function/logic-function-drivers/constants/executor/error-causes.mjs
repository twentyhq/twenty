const MAX_CAUSE_DEPTH = 3;
const MAX_ERROR_DESCRIPTION_LENGTH = 500;
const CAUSE_SEPARATOR = '; caused by ';

// AggregateError (ECONNREFUSED on a dual-stack host) has an empty message and keeps its reasons in errors.
const getNextCause = (error) =>
  error.cause ?? (Array.isArray(error.errors) ? error.errors[0] : undefined);

const describeError = (error) => {
  if (typeof error !== 'object' || error === null) {
    return String(error).slice(0, MAX_ERROR_DESCRIPTION_LENGTH);
  }

  const code =
    typeof error.code === 'string' && error.code !== ''
      ? ` [${error.code}]`
      : '';
  const message =
    typeof error.message === 'string' && error.message !== ''
      ? `: ${error.message}`
      : '';

  return `${String(error.name ?? 'Error')}${code}${message}`.slice(
    0,
    MAX_ERROR_DESCRIPTION_LENGTH,
  );
};

const describeCauses = (error) => {
  const causeDescriptions = [];
  let cause = getNextCause(error);

  while (
    cause !== undefined &&
    cause !== null &&
    causeDescriptions.length < MAX_CAUSE_DEPTH
  ) {
    causeDescriptions.push(describeError(cause));
    cause = typeof cause === 'object' ? getNextCause(cause) : undefined;
  }

  return causeDescriptions;
};

export const describeErrorWithCauses = (error) => {
  try {
    return [describeError(error), ...describeCauses(error)].join(
      CAUSE_SEPARATOR,
    );
  } catch {
    return 'an error that could not be described';
  }
};

// Runtimes only report name, message and stack, so fetch failures would read as a bare "fetch failed".
export const appendCausesToErrorMessage = (error) => {
  if (!(error instanceof Error)) {
    return error;
  }

  try {
    const causeDescriptions = describeCauses(error);

    if (causeDescriptions.length > 0) {
      error.message = [error.message, ...causeDescriptions].join(
        CAUSE_SEPARATOR,
      );
    }
  } catch {
    // A frozen error or a throwing getter keeps the original message.
  }

  return error;
};
