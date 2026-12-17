import { useLingui } from '@lingui/react/macro';
import { type editor } from 'monaco-editor';
import { TEMPLATE_VARIABLE_SYNTAX_EXAMPLE } from 'twenty-shared/utils';

import { useCampaignVariables } from '@/activities/emails/hooks/useCampaignVariables';
import { findCampaignHtmlVariableProblems } from '@/activities/emails/utils/findCampaignHtmlVariableProblems';

// monaco.MarkerSeverity.Error; markers are built outside onMount, where the enum is not in reach.
const ERROR_MARKER_SEVERITY = 8;

const getCodePositionAtOffset = ({
  code,
  offset,
}: {
  code: string;
  offset: number;
}) => {
  const codeBeforeOffset = code.slice(0, offset);

  return {
    lineNumber: codeBeforeOffset.split('\n').length,
    column: offset - codeBeforeOffset.lastIndexOf('\n'),
  };
};

export const useCampaignHtmlVariableMarkers = () => {
  const { t } = useLingui();
  const variables = useCampaignVariables();
  const knownVariableNames = new Set(variables.map(({ name }) => name));

  return (html: string): editor.IMarkerData[] =>
    findCampaignHtmlVariableProblems({ html, knownVariableNames }).map(
      (problem) => {
        const start = getCodePositionAtOffset({
          code: html,
          offset: problem.startOffset,
        });
        const end = getCodePositionAtOffset({
          code: html,
          offset: problem.endOffset,
        });

        return {
          severity: ERROR_MARKER_SEVERITY,
          message:
            problem.type === 'unknown'
              ? t`${problem.name} is not a campaign variable.`
              : t`Write a variable as ${TEMPLATE_VARIABLE_SYNTAX_EXAMPLE}.`,
          startLineNumber: start.lineNumber,
          startColumn: start.column,
          endLineNumber: end.lineNumber,
          endColumn: end.column,
        };
      },
    );
};
