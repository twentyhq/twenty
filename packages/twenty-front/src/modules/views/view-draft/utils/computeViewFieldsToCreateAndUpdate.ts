import isEmpty from 'lodash.isempty';
import { isDefined } from 'twenty-shared/utils';

import { type ViewField } from '@/views/types/ViewField';
import {
  type CreateViewFieldInput,
  type UpdateViewFieldMutationVariables,
} from '~/generated-metadata/graphql';
import { getDirtyFields } from '~/utils/getDirtyFields';
import { removeTypenames } from '~/utils/removeTypenames';

export const computeViewFieldsToCreateAndUpdate = ({
  viewId,
  viewFieldsToSave,
  currentViewFields,
}: {
  viewId: string;
  viewFieldsToSave: Omit<ViewField, 'definition'>[];
  currentViewFields: ViewField[];
}) => {
  const viewFieldsToCreate: CreateViewFieldInput[] = [];
  const viewFieldsToUpdate: UpdateViewFieldMutationVariables[] = [];

  for (const viewFieldToSave of viewFieldsToSave) {
    const createViewFieldInput: CreateViewFieldInput = {
      id: viewFieldToSave.id,
      fieldMetadataId: viewFieldToSave.fieldMetadataId,
      position: viewFieldToSave.position,
      isVisible: viewFieldToSave.isVisible,
      isCanonical: viewFieldToSave.isCanonical,
      relationTargetFieldMetadataId:
        viewFieldToSave.relationTargetFieldMetadataId,
      relationScope: removeTypenames(viewFieldToSave.relationScope),
      label: viewFieldToSave.label,
      size: viewFieldToSave.size,
      aggregateOperation: viewFieldToSave.aggregateOperation,
      viewId,
    };

    const existingField = currentViewFields.find(
      (currentViewField) => currentViewField.id === viewFieldToSave.id,
    );

    if (!isDefined(existingField)) {
      viewFieldsToCreate.push(createViewFieldInput);
      continue;
    }

    const updatedProperties = {
      position: createViewFieldInput.position,
      size: createViewFieldInput.size,
      isVisible: createViewFieldInput.isVisible,
      aggregateOperation: createViewFieldInput.aggregateOperation,
      relationScope: createViewFieldInput.relationScope ?? null,
      relationTargetFieldMetadataId:
        createViewFieldInput.relationTargetFieldMetadataId ?? null,
      label: createViewFieldInput.label ?? null,
    };

    const existingProperties: typeof updatedProperties = {
      position: existingField.position,
      size: existingField.size,
      isVisible: existingField.isVisible,
      aggregateOperation: existingField.aggregateOperation,
      relationScope: removeTypenames(existingField.relationScope) ?? null,
      relationTargetFieldMetadataId:
        existingField.relationTargetFieldMetadataId ?? null,
      label: existingField.label ?? null,
    };

    const changedProperties = getDirtyFields(
      updatedProperties,
      existingProperties,
    );

    if (isEmpty(changedProperties)) {
      continue;
    }

    viewFieldsToUpdate.push({
      input: {
        id: existingField.id,
        // Column settings are sent only when changed, so a resize never rewrites them
        update: {
          aggregateOperation: createViewFieldInput.aggregateOperation,
          isVisible: createViewFieldInput.isVisible,
          position: createViewFieldInput.position,
          size: createViewFieldInput.size,
          ...changedProperties,
        },
      },
    });
  }

  return { viewFieldsToCreate, viewFieldsToUpdate };
};
