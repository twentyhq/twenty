import { isObject, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import {
  WorkflowActionType,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getFindRecordsFilterIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-find-records-filter-issues.util';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const getWorkflowRecordStepMetadataIssues = ({
  steps,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  objectIdByNameSingular,
}: {
  steps: WorkflowAction[];
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  objectIdByNameSingular: Record<string, string>;
}): WorkflowValidationIssue[] => {
  const issues: WorkflowValidationIssue[] = [];

  for (const step of steps) {
    if (step.type !== WorkflowActionType.FIND_RECORDS) {
      continue;
    }

    const input = step.settings.input;
    const objectName =
      isObject(input) && 'objectName' in input ? input.objectName : undefined;

    const flatObjectMetadata = isString(objectName)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: objectIdByNameSingular[objectName],
          flatEntityMaps: flatObjectMetadataMaps,
        })
      : undefined;

    if (!isDefined(flatObjectMetadata)) {
      continue;
    }

    issues.push(
      ...getFindRecordsFilterIssues({
        step,
        flatObjectMetadata,
        flatFieldMetadataMaps,
      }),
    );
  }

  return issues;
};
