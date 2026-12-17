import {
  isDefined,
  parseTemplateVariableWithFallback,
  TEMPLATE_VARIABLE_PATTERN,
} from 'twenty-shared/utils';

type CampaignHtmlVariableProblem = {
  startOffset: number;
  endOffset: number;
} & ({ type: 'malformed' } | { type: 'unknown'; name: string });

export const findCampaignHtmlVariableProblems = ({
  html,
  knownVariableNames,
}: {
  html: string;
  knownVariableNames: ReadonlySet<string>;
}): CampaignHtmlVariableProblem[] => {
  const problems: CampaignHtmlVariableProblem[] = [];

  for (const { 0: rawTemplateVariable, index } of html.matchAll(
    TEMPLATE_VARIABLE_PATTERN,
  )) {
    const startOffset = index;
    const endOffset = index + rawTemplateVariable.length;
    const templateVariable =
      parseTemplateVariableWithFallback(rawTemplateVariable);

    if (!isDefined(templateVariable)) {
      problems.push({ type: 'malformed', startOffset, endOffset });
      continue;
    }

    if (!knownVariableNames.has(templateVariable.name)) {
      problems.push({
        type: 'unknown',
        name: templateVariable.name,
        startOffset,
        endOffset,
      });
    }
  }

  // Same rule as findMalformedTemplateVariable: any "{{" outside a variable fails the send.
  const htmlWithoutVariables = html.replace(
    TEMPLATE_VARIABLE_PATTERN,
    (rawTemplateVariable) => ' '.repeat(rawTemplateVariable.length),
  );

  for (const { index: startOffset } of htmlWithoutVariables.matchAll(/{{/g)) {
    const closingOffset = htmlWithoutVariables.indexOf('}}', startOffset);

    problems.push({
      type: 'malformed',
      startOffset,
      endOffset: closingOffset === -1 ? startOffset + 2 : closingOffset + 2,
    });
  }

  return problems;
};
