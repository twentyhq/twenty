import { isDefined } from 'twenty-shared/utils';

import { escapeRegularExpression } from 'src/engine/twenty-orm/sql/utils/escape-regular-expression.util';
import { JSON_WEB_TOKEN_PATTERN } from 'src/engine/core-modules/logic-function/logic-function-executor/constants/json-web-token-pattern.constant';
import { MIN_REDACTED_SECRET_VALUE_LENGTH } from 'src/engine/core-modules/logic-function/logic-function-executor/constants/min-redacted-secret-value-length.constant';
import { REDACTED_SECRET_VALUE } from 'src/engine/core-modules/logic-function/logic-function-executor/constants/redacted-secret-value.constant';

export const redactSecretValues = ({
  text,
  secretValues,
}: {
  text: string;
  // null: the full list could not be read, so no text is shown.
  secretValues: string[] | null;
}): string => {
  if (!isDefined(secretValues)) {
    return text.length === 0 ? text : REDACTED_SECRET_VALUE;
  }

  const matchedValues = [
    ...new Set(
      secretValues.flatMap((secretValue) => [
        secretValue,
        // Serialized output escapes quotes and backslashes, which changes the text to match.
        JSON.stringify(secretValue).slice(1, -1),
      ]),
    ),
  ]
    .filter(
      (secretValue) => secretValue.length >= MIN_REDACTED_SECRET_VALUE_LENGTH,
    )
    // Longest first, so a secret containing another is redacted whole.
    .sort((left, right) => right.length - left.length);

  // A token comes first: a secret that is only its prefix would otherwise leave the rest of it.
  const pattern = new RegExp(
    [
      JSON_WEB_TOKEN_PATTERN.source,
      ...matchedValues.map(escapeRegularExpression),
    ].join('|'),
    'g',
  );

  return text.replace(pattern, REDACTED_SECRET_VALUE);
};
