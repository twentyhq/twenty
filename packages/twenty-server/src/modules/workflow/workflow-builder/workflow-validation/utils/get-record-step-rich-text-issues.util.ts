import { richTextValueSchema } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type WorkflowRecordWriteAction } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-record-action.type';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { findRichTextFieldNames } from 'src/modules/workflow/workflow-executor/utils/find-rich-text-field-names.util';

export const getRecordStepRichTextIssues = ({
  step,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  objectIdByNameSingular,
}: {
  step: WorkflowRecordWriteAction;
} & Omit<
  WorkflowValidationContext,
  'application'
>): WorkflowValidationIssue[] => {
  const { objectName, objectRecord } = step.settings.input;
  const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: objectIdByNameSingular[objectName],
    flatEntityMaps: flatObjectMetadataMaps,
  });

  if (!isDefined(flatObjectMetadata)) {
    return [];
  }

  return findRichTextFieldNames({ flatObjectMetadata, flatFieldMetadataMaps })
    .filter(
      (fieldName) =>
        isDefined(objectRecord[fieldName]) &&
        !richTextValueSchema.strict().safeParse(objectRecord[fieldName])
          .success,
    )
    .map((fieldName) => ({
      severity: 'error',
      code: 'INVALID_RICH_TEXT_FIELD',
      message: `Rich text field "${fieldName}" in step "${step.name ?? step.id}" must be a rich text object (e.g. { "markdown": "..." }), not a plain value.`,
      stepId: step.id,
    }));
};
