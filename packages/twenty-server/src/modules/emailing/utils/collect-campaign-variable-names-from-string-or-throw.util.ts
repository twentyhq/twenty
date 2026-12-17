import { msg } from '@lingui/core/macro';
import {
  findMalformedTemplateVariableRanges,
  isDefined,
  parseTemplateVariableWithFallback,
  TEMPLATE_VARIABLE_PATTERN,
  TEMPLATE_VARIABLE_SYNTAX_EXAMPLE,
} from 'twenty-shared/utils';

import {
  EmailingDomainException,
  EmailingDomainExceptionCode,
} from 'src/engine/core-modules/emailing-domain/exceptions/emailing-domain.exception';

export const collectCampaignVariableNamesFromStringOrThrow = (
  value: unknown,
): Set<string> => {
  const names = new Set<string>();

  if (typeof value !== 'string') {
    return names;
  }

  const [malformedRange] = findMalformedTemplateVariableRanges(value);

  if (isDefined(malformedRange)) {
    const malformedTemplateVariable = value.slice(
      malformedRange.startOffset,
      malformedRange.endOffset,
    );
    const expectedSyntax = TEMPLATE_VARIABLE_SYNTAX_EXAMPLE;

    throw new EmailingDomainException(
      `Malformed campaign variable: ${malformedTemplateVariable}. Expected ${expectedSyntax}`,
      EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE,
      {
        userFriendlyMessage: msg`This campaign has a variable written in the wrong format: ${malformedTemplateVariable}. Write it as ${expectedSyntax}.`,
      },
    );
  }

  for (const [rawTemplateVariable] of value.matchAll(
    TEMPLATE_VARIABLE_PATTERN,
  )) {
    const campaignVariable =
      parseTemplateVariableWithFallback(rawTemplateVariable);

    if (isDefined(campaignVariable)) {
      names.add(campaignVariable.name);
    }
  }

  return names;
};
