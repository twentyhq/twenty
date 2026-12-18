import { isString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { WORKFLOW_SETTING_RULES_BY_KIND } from 'src/modules/workflow/workflow-builder/workflow-validation/constants/workflow-setting-rules-by-kind.constant';
import { type WorkflowSettingDeclaration } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-declaration.type';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const getInputValue = (input: unknown, key: string): unknown =>
  isPlainObject(input) ? input[key] : undefined;

const isMissingValue = (value: unknown): boolean =>
  !isDefined(value) || (Array.isArray(value) && value.length === 0);

export const getWorkflowStepSettingIssues = ({
  step,
  declarations,
  context,
}: {
  step: Pick<WorkflowAction, 'id' | 'name'> & { settings: { input?: unknown } };
  declarations: WorkflowSettingDeclaration[];
  context: WorkflowValidationContext;
}): WorkflowValidationIssue[] =>
  declarations.flatMap((declaration) => {
    const path = `settings.input.${declaration.inputKey}`;
    const value = getInputValue(step.settings.input, declaration.inputKey);

    if (declaration.isRequired === true && isMissingValue(value)) {
      return [
        {
          severity: 'error',
          code: 'MISSING_SETTING',
          message: `Step "${step.name ?? step.id}" has no ${declaration.inputKey}.`,
          stepId: step.id,
          path,
          hint: `Set ${path}; it cannot be empty.`,
        },
      ];
    }

    const objectName =
      'objectInputKey' in declaration
        ? getInputValue(step.settings.input, declaration.objectInputKey)
        : undefined;

    return WORKFLOW_SETTING_RULES_BY_KIND[declaration.kind]({
      step,
      path,
      value,
      flatObjectMetadata: isString(objectName)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: context.objectIdByNameSingular[objectName],
            flatEntityMaps: context.flatObjectMetadataMaps,
          })
        : undefined,
      ...context,
    });
  });
