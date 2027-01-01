import { type Monaco } from '@monaco-editor/react';
import { type editor } from 'monaco-editor';
import {
  formatTemplateVariableWithFallback,
  isDefined,
} from 'twenty-shared/utils';

import { findTemplateVariableFallbacksByName } from '@/advanced-text-editor/utils/findTemplateVariableFallbacksByName';

const OPEN_TEMPLATE_VARIABLE_BEFORE_CURSOR_REGEX = /\{\{[^{}]*$/;
const AUTO_CLOSED_BRACES_AFTER_CURSOR_REGEX = /^\}{0,2}/;

export const registerTemplateVariableCompletion = ({
  monaco,
  codeEditor,
  templateVariables,
}: {
  monaco: Monaco;
  codeEditor: editor.IStandaloneCodeEditor;
  templateVariables: { label: string; name: string }[];
}) => {
  const completionProvider = monaco.languages.registerCompletionItemProvider(
    'html',
    {
      triggerCharacters: ['{'],
      provideCompletionItems: (model, position) => {
        const lineContent = model.getLineContent(position.lineNumber);
        const openTemplateVariable = lineContent
          .slice(0, position.column - 1)
          .match(OPEN_TEMPLATE_VARIABLE_BEFORE_CURSOR_REGEX)?.[0];

        if (
          model !== codeEditor.getModel() ||
          !isDefined(openTemplateVariable)
        ) {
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
        const fallbacksByName = findTemplateVariableFallbacksByName({
          rawContent: model.getValue(),
          editorContent: undefined,
        });

        return {
          suggestions: templateVariables.map(({ label, name }, index) => {
            const rawTemplateVariable = formatTemplateVariableWithFallback({
              name,
              fallback: fallbacksByName.get(name),
            });

            return {
              label,
              kind: monaco.languages.CompletionItemKind.Variable,
              detail: rawTemplateVariable,
              filterText: rawTemplateVariable,
              insertText: rawTemplateVariable,
              sortText: index.toString().padStart(4, '0'),
              range,
            };
          }),
        };
      },
    },
  );

  codeEditor.onDidDispose(() => completionProvider.dispose());
};
