import isEmpty from 'lodash.isempty';
import { isDefined } from 'twenty-shared/utils';

import { type ViewField } from '@/views/types/ViewField';
import { getViewFieldChanges } from '@/views/view-draft/utils/getViewFieldChanges';
import {
  type CreateViewFieldInput,
  type UpdateViewFieldMutationVariables,
} from '~/generated-metadata/graphql';
import { removeTypenames } from '~/utils/removeTypenames';

export const computeViewFieldsToCreateAndUpdate = ({
  viewId,
  viewFieldsToSave,
  currentViewFields,
  shouldSendChangedPropertiesOnly = false,
}: {
  viewId: string;
  viewFieldsToSave: Omit<ViewField, 'definition'>[];
  currentViewFields: ViewField[];
  shouldSendChangedPropertiesOnly?: boolean;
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

    const changedProperties = getViewFieldChanges({
      viewField: viewFieldToSave,
      savedViewField: existingField,
    });

    if (isEmpty(changedProperties)) {
      continue;
    }

    viewFieldsToUpdate.push({
      input: {
        id: existingField.id,
        // Column settings are sent only when changed, so a resize never rewrites them
        update: shouldSendChangedPropertiesOnly
          ? changedProperties
          : {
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
