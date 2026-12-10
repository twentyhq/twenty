import { isNonEmptyString } from 'twenty-shared/utils';

// A message's Connection header names the other headers that only apply to its own hop (RFC 9110, section 7.6.1).
export const getConnectionHeaderNames = (rawHeaders: string[]): string[] =>
  rawHeaders.flatMap((value, index) =>
    index % 2 === 0 && value.toLowerCase() === 'connection'
      ? rawHeaders[index + 1]
          .split(',')
          .map((name) => name.trim().toLowerCase())
          .filter(isNonEmptyString)
      : [],
  );
