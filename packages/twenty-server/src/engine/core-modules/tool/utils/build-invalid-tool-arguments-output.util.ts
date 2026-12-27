import { z } from 'zod';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

const MAX_ISSUES = 3;
const MAX_DETAIL_LENGTH = 300;

const boundDetail = (text: string) =>
  text.length > MAX_DETAIL_LENGTH
    ? `${text.slice(0, MAX_DETAIL_LENGTH)}…`
    : text;

const describeIssue = (issue: z.core.$ZodIssue): string => {
  switch (issue.code) {
    case 'invalid_type':
      return issue.expected === 'int'
        ? issue.message
        : `expected ${issue.expected}`;
    case 'invalid_format':
      return issue.format === 'uuid' ? 'expected uuid' : issue.message;
    case 'invalid_union':
      return 'match one of the allowed input shapes';
    default:
      return issue.message;
  }
};

const describeValidationError = (error: Error): string => {
  if (!(error instanceof z.ZodError)) {
    return 'Check the input schema for the required fields and types';
  }

  const details = error.issues.slice(0, MAX_ISSUES).map((issue) => {
    const path = z.core.toDotPath(issue.path) || 'arguments';

    return boundDetail(`${path}: ${describeIssue(issue)}`);
  });
  const omitted = error.issues.length - details.length;

  if (omitted > 0) {
    details.push(`${omitted} more validation issue${omitted === 1 ? '' : 's'}`);
  }

  return details.join('. ');
};

export const buildInvalidToolArgumentsOutput = ({
  toolName,
  error,
}: {
  toolName: string;
  error: Error | { unknownKeys: string[]; acceptedKeys: string[] };
}): ToolOutput => {
  const details =
    'unknownKeys' in error
      ? `Check unknown argument(s) ${boundDetail(error.unknownKeys.join(', '))}. Accepted arguments: ${boundDetail(error.acceptedKeys.join(', '))}`
      : describeValidationError(error);

  return {
    success: false,
    message: `Invalid arguments for ${toolName}`,
    error: `${toolName} did not run. ${details}. Correct only the invalid arguments and keep the others unchanged.`,
  };
};
