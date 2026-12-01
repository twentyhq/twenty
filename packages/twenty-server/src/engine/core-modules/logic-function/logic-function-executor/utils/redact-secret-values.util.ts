import { JSON_WEB_TOKEN_PATTERN } from 'src/engine/core-modules/logic-function/logic-function-executor/constants/json-web-token-pattern.constant';
import { MIN_REDACTED_SECRET_VALUE_LENGTH } from 'src/engine/core-modules/logic-function/logic-function-executor/constants/min-redacted-secret-value-length.constant';
import { REDACTED_SECRET_VALUE } from 'src/engine/core-modules/logic-function/logic-function-executor/constants/redacted-secret-value.constant';

export const redactSecretValues = ({
  text,
  secretValues,
}: {
  text: string;
  secretValues: string[];
}): string =>
  [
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
    .sort((left, right) => right.length - left.length)
    .reduce(
      (redactedText, secretValue) =>
        redactedText.split(secretValue).join(REDACTED_SECRET_VALUE),
      text,
    )
    .replace(JSON_WEB_TOKEN_PATTERN, REDACTED_SECRET_VALUE);
