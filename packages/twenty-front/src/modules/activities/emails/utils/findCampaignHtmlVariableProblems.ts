import {
  findMalformedTemplateVariableRanges,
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

  for (const { startOffset, endOffset } of findMalformedTemplateVariableRanges(
    html,
  )) {
    const lineEndOffset = html.indexOf('\n', startOffset);

    // An unclosed "{{" runs to the end of the HTML; underline only its line.
    problems.push({
      type: 'malformed',
      startOffset,
      endOffset:
        lineEndOffset === -1 ? endOffset : Math.min(endOffset, lineEndOffset),
    });
  }

  for (const { 0: rawTemplateVariable, index } of html.matchAll(
    TEMPLATE_VARIABLE_PATTERN,
  )) {
    const templateVariable =
      parseTemplateVariableWithFallback(rawTemplateVariable);

    if (
      isDefined(templateVariable) &&
      !knownVariableNames.has(templateVariable.name)
    ) {
      problems.push({
        type: 'unknown',
        name: templateVariable.name,
        startOffset: index,
        endOffset: index + rawTemplateVariable.length,
      });
    }
  }

  return problems;
};
