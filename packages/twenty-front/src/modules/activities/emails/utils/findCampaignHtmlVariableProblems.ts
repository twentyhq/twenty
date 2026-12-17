import {
  isDefined,
  parseTemplateVariableWithFallback,
  TEMPLATE_VARIABLE_PATTERN,
} from 'twenty-shared/utils';

type CampaignHtmlVariableProblem = {
  startOffset: number;
  endOffset: number;
} & ({ type: 'malformed' } | { type: 'unknown'; name: string });

export const findCampaignHtmlVariableProblems = (
  html: string,
  knownVariableNames: ReadonlySet<string>,
): CampaignHtmlVariableProblem[] => {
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

  return problems;
};
