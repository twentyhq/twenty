import { isNonEmptyString } from '@sniptt/guards';

const RECORD_ID_PREFIX_REGEX =
  /\b[\w-]+ [0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}: /gi;

export const getToolErrorSummary = (
  errorText: string | undefined,
): string | undefined => {
  const [firstLine] = (errorText ?? '').split('\n');
  const summary = firstLine.replace(RECORD_ID_PREFIX_REGEX, '').trim();

  return isNonEmptyString(summary) ? summary : undefined;
};
