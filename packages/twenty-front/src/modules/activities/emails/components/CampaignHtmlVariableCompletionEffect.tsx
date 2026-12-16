import { useEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useCampaignEmailEditorVariables } from '@/activities/emails/hooks/useCampaignEmailEditorVariables';
import { type EmailHtmlVariableCompletionComponent } from '@/activities/emails/types/EmailHtmlVariableCompletionComponent';

const OPEN_TEMPLATE_VARIABLE_BEFORE_CURSOR_REGEX = /\{\{[^{}]*$/;
const AUTO_CLOSED_BRACES_AFTER_CURSOR_REGEX = /^\}{0,2}/;

export const CampaignHtmlVariableCompletionEffect: EmailHtmlVariableCompletionComponent =
  ({ codeEditor, monaco }) => {
    const { listVariablesWithExistingFallback } =
      useCampaignEmailEditorVariables();
    // Read when suggesting, so fallbacks reflect the HTML typed since the provider registered.
    const listVariablesRef = useRef(listVariablesWithExistingFallback);

    useEffect(() => {
      listVariablesRef.current = listVariablesWithExistingFallback;
    });

    useEffect(() => {
      const completionProvider =
        monaco.languages.registerCompletionItemProvider('html', {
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
              suggestions: listVariablesRef
                .current()
                .map(({ label, rawTemplateVariable }, index) => ({
                  label,
                  kind: monaco.languages.CompletionItemKind.Variable,
                  detail: rawTemplateVariable,
                  filterText: rawTemplateVariable,
                  insertText: rawTemplateVariable,
                  sortText: index.toString().padStart(4, '0'),
                  range,
                })),
            };
          },
        });

      return () => completionProvider.dispose();
    }, [codeEditor, monaco]);

    return null;
  };
