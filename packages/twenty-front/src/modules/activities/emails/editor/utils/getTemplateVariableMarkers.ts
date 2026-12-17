import { t } from '@lingui/core/macro';
import { type editor } from 'monaco-editor';
import {
  findMalformedTemplateVariableRanges,
  isDefined,
  parseTemplateVariableWithFallback,
  TEMPLATE_VARIABLE_PATTERN,
  TEMPLATE_VARIABLE_SYNTAX_EXAMPLE,
} from 'twenty-shared/utils';

// monaco.MarkerSeverity.Error, kept literal so the monaco-editor runtime stays out of this module.
const ERROR_MARKER_SEVERITY = 8;

export const getTemplateVariableMarkers = ({
  html,
  templateVariables,
}: {
  html: string;
  templateVariables: { name: string }[];
}): editor.IMarkerData[] => {
  const knownVariableNames = new Set(templateVariables.map(({ name }) => name));

  return html.split('\n').flatMap((line, lineIndex) => {
    const malformedVariables = findMalformedTemplateVariableRanges(line).map(
      (range) => ({
        ...range,
        message: t`Write a variable as ${TEMPLATE_VARIABLE_SYNTAX_EXAMPLE}.`,
      }),
    );

    const unknownVariables = Array.from(
      line.matchAll(TEMPLATE_VARIABLE_PATTERN),
    ).flatMap(({ 0: rawTemplateVariable, index }) => {
      const variableName =
        parseTemplateVariableWithFallback(rawTemplateVariable)?.name;

      if (!isDefined(variableName) || knownVariableNames.has(variableName)) {
        return [];
      }

      return [
        {
          startOffset: index,
          endOffset: index + rawTemplateVariable.length,
          message: t`${variableName} is not an available variable.`,
        },
      ];
    });

    return [...malformedVariables, ...unknownVariables].map(
      ({ startOffset, endOffset, message }) => ({
        severity: ERROR_MARKER_SEVERITY,
        message,
        startLineNumber: lineIndex + 1,
        startColumn: startOffset + 1,
        endLineNumber: lineIndex + 1,
        endColumn: endOffset + 1,
      }),
    );
  });
};
