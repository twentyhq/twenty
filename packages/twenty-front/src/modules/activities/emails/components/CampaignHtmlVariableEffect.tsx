import { useLingui } from '@lingui/react/macro';
import { useEffect } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { useCampaignEmailEditorVariables } from '@/activities/emails/hooks/useCampaignEmailEditorVariables';
import { type EmailHtmlVariableEffectComponent } from '@/activities/emails/types/EmailHtmlVariableEffectComponent';
import { findCampaignHtmlVariableProblems } from '@/activities/emails/utils/findCampaignHtmlVariableProblems';

const OPEN_TEMPLATE_VARIABLE_BEFORE_CURSOR_REGEX = /\{\{[^{}]*$/;
const AUTO_CLOSED_BRACES_AFTER_CURSOR_REGEX = /^\}{0,2}/;
const CAMPAIGN_VARIABLE_MARKER_OWNER = 'campaign-variables';
const EXPECTED_VARIABLE_SYNTAX = doNotTranslate(
  '{{jobTitle}} or {{jobTitle | default: "there"}}',
);

export const CampaignHtmlVariableEffect: EmailHtmlVariableEffectComponent = ({
  codeEditor,
  monaco,
}) => {
  const { t } = useLingui();
  const { variables, listVariablesWithExistingFallback } =
    useCampaignEmailEditorVariables();

  // Re-registers on each render so suggested fallbacks match the HTML typed so far.
  useEffect(() => {
    const completionProvider = monaco.languages.registerCompletionItemProvider(
      'html',
      {
        triggerCharacters: ['{'],
        provideCompletionItems: (model, position) => {
          if (model !== codeEditor.getModel()) {
            return { suggestions: [] };
          }

          const lineContent = model.getLineContent(position.lineNumber);
          const openTemplateVariable = lineContent
            .slice(0, position.column - 1)
            .match(OPEN_TEMPLATE_VARIABLE_BEFORE_CURSOR_REGEX)?.[0];

          if (!isDefined(openTemplateVariable)) {
            return { suggestions: [] };
          }

          const autoClosedBraces =
            lineContent
              .slice(position.column - 1)
              .match(AUTO_CLOSED_BRACES_AFTER_CURSOR_REGEX)?.[0] ?? '';
          const range = new monaco.Range(
            position.lineNumber,
            position.column - openTemplateVariable.length,
            position.lineNumber,
            position.column + autoClosedBraces.length,
          );

          return {
            suggestions: listVariablesWithExistingFallback().map(
              ({ label, rawTemplateVariable }, index) => ({
                label,
                kind: monaco.languages.CompletionItemKind.Variable,
                detail: rawTemplateVariable,
                filterText: rawTemplateVariable,
                insertText: rawTemplateVariable,
                sortText: index.toString().padStart(4, '0'),
                range,
              }),
            ),
          };
        },
      },
    );

    return () => completionProvider.dispose();
  }, [codeEditor, monaco, listVariablesWithExistingFallback]);

  // Mirrors the server's send checks, so a typo shows while typing instead of as a failed send.
  useEffect(() => {
    const knownVariableNames = new Set(variables.map(({ name }) => name));

    const updateMarkers = () => {
      const model = codeEditor.getModel();

      if (!isDefined(model)) {
        return;
      }

      monaco.editor.setModelMarkers(
        model,
        CAMPAIGN_VARIABLE_MARKER_OWNER,
        findCampaignHtmlVariableProblems({
          html: model.getValue(),
          knownVariableNames,
        }).map((problem) => {
          const start = model.getPositionAt(problem.startOffset);
          const end = model.getPositionAt(problem.endOffset);

          return {
            severity: monaco.MarkerSeverity.Error,
            message:
              problem.type === 'unknown'
                ? t`${problem.name} is not a campaign variable.`
                : t`Write a variable as ${EXPECTED_VARIABLE_SYNTAX}.`,
            startLineNumber: start.lineNumber,
            startColumn: start.column,
            endLineNumber: end.lineNumber,
            endColumn: end.column,
          };
        }),
      );
    };

    updateMarkers();

    const contentListener = codeEditor.onDidChangeModelContent(updateMarkers);

    return () => {
      contentListener.dispose();

      const model = codeEditor.getModel();

      if (isDefined(model)) {
        monaco.editor.setModelMarkers(
          model,
          CAMPAIGN_VARIABLE_MARKER_OWNER,
          [],
        );
      }
    };
  }, [codeEditor, monaco, variables, t]);

  return null;
};
