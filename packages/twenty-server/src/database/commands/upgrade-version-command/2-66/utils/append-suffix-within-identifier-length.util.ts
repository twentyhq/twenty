import { IDENTIFIER_MAX_CHAR_LENGTH } from 'twenty-shared/metadata';

export const appendSuffixWithinIdentifierLength = ({
  value,
  suffix,
}: {
  value: string;
  suffix: string;
}): string =>
  `${value.slice(0, IDENTIFIER_MAX_CHAR_LENGTH - suffix.length).trimEnd()}${suffix}`;
