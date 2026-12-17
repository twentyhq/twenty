import { t } from '@lingui/core/macro';
import { type Monaco } from '@monaco-editor/react';
import { type editor } from 'monaco-editor';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  isDefined,
  parseTemplateVariableWithFallback,
} from 'twenty-shared/utils';

// Monaco compiles searches with the unicode flag, where an unescaped `{` is a syntax error.
const TEMPLATE_VARIABLE_SEARCH = String.raw`\{\{[^{}]+\}\}`;
// A `{{` that opens no variable (`{{{name}}}` is braces around one), up to the next `}}` on its line.
const UNCLOSED_TEMPLATE_VARIABLE_SEARCH = String.raw`\{\{(?!\{?[^{}]+\}\}).*?(?:\}\}|$)`;
const TEMPLATE_VARIABLE_SYNTAX_EXAMPLE = doNotTranslate(
  '{{jobTitle}} or {{jobTitle | default: "there"}}',
);
const TEMPLATE_VARIABLE_MARKER_OWNER = 'templateVariables';

export const registerTemplateVariableMarkers = ({
  monaco,
  codeEditor,
  templateVariables,
}: {
  monaco: Monaco;
  codeEditor: editor.IStandaloneCodeEditor;
  templateVariables: { name: string }[];
}) => {
  const knownVariableNames = new Set(templateVariables.map(({ name }) => name));

  const updateMarkers = () => {
    const model = codeEditor.getModel();

    if (!isDefined(model)) {
      return;
    }

    const malformedMessage = t`Write a variable as ${TEMPLATE_VARIABLE_SYNTAX_EXAMPLE}.`;

    const unclosedVariables = model
      .findMatches(
        UNCLOSED_TEMPLATE_VARIABLE_SEARCH,
        false,
        true,
        true,
        null,
        false,
      )
      .map(({ range }) => ({ range, message: malformedMessage }));

    const invalidVariables = model
      .findMatches(TEMPLATE_VARIABLE_SEARCH, false, true, true, null, true)
      .flatMap(({ range, matches }) => {
        const variableName = parseTemplateVariableWithFallback(
          matches?.[0] ?? '',
        )?.name;

        if (!isDefined(variableName)) {
          return [{ range, message: malformedMessage }];
        }

        if (knownVariableNames.has(variableName)) {
          return [];
        }

        return [
          { range, message: t`${variableName} is not an available variable.` },
        ];
      });

    monaco.editor.setModelMarkers(
      model,
      TEMPLATE_VARIABLE_MARKER_OWNER,
      [...unclosedVariables, ...invalidVariables].map(({ range, message }) => ({
        ...range,
        message,
        severity: monaco.MarkerSeverity.Error,
      })),
    );
  };

  updateMarkers();
  codeEditor.onDidChangeModelContent(updateMarkers);
};
