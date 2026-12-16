import {
  STANDARD_OBJECTS,
  type StandardObjectDefinition,
} from 'twenty-shared/metadata';
import { type ViewSortDirection } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { type AllStandardObjectFieldName } from 'src/engine/workspace-manager/twenty-standard-application/types/all-standard-object-field-name.type';
import { type AllStandardObjectName } from 'src/engine/workspace-manager/twenty-standard-application/types/all-standard-object-name.type';
import { type AllStandardObjectViewName } from 'src/engine/workspace-manager/twenty-standard-application/types/all-standard-object-view-name.type';
import { type AllStandardObjectViewSortName } from 'src/engine/workspace-manager/twenty-standard-application/types/all-standard-object-view-sort-name.type';
import { type StandardBuilderArgs } from 'src/engine/workspace-manager/twenty-standard-application/types/metadata-standard-buillder-args.type';

export type CreateStandardViewSortOptions<
  O extends AllStandardObjectName,
  V extends AllStandardObjectViewName<O>,
> = {
  viewName: V;
  viewSortName: AllStandardObjectViewSortName<O, V>;
  fieldName: AllStandardObjectFieldName<O>;
  direction: ViewSortDirection;
};

export type CreateStandardViewSortArgs<
  O extends AllStandardObjectName = AllStandardObjectName,
  V extends AllStandardObjectViewName<O> = AllStandardObjectViewName<O>,
> = StandardBuilderArgs<'viewSort'> & {
  objectName: O;
  context: CreateStandardViewSortOptions<O, V>;
};

export const createStandardViewSortFlatMetadata = <
  O extends AllStandardObjectName,
  V extends AllStandardObjectViewName<O>,
>({
  workspaceId,
  objectName,
  context: { viewName, viewSortName, fieldName, direction },
  standardObjectMetadataRelatedEntityIds,
  twentyStandardApplicationId,
  now,
}: CreateStandardViewSortArgs<O, V>): FlatViewSort => {
  const objectDefinition: StandardObjectDefinition =
    STANDARD_OBJECTS[objectName];

  const viewDefinition = objectDefinition.views?.[viewName];
  const viewSortDefinition = viewDefinition?.viewSorts?.[viewSortName];
  const fieldDefinition = objectDefinition.fields[fieldName];

  if (!isDefined(viewDefinition) || !isDefined(viewSortDefinition)) {
    throw new ApplicationException(
      `Invalid configuration ${objectName} ${String(viewName)} ${String(viewSortName)}`,
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }

  return {
    id: v7(),
    universalIdentifier: viewSortDefinition.universalIdentifier,
    applicationId: twentyStandardApplicationId,
    applicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION.universalIdentifier,
    workspaceId,
    viewId:
      standardObjectMetadataRelatedEntityIds[objectName].views[viewName].id,
    viewUniversalIdentifier: viewDefinition.universalIdentifier,
    fieldMetadataId:
      standardObjectMetadataRelatedEntityIds[objectName].fields[fieldName].id,
    fieldMetadataUniversalIdentifier: fieldDefinition.universalIdentifier,
    direction,
    subFieldName: null,
    relationTargetFieldMetadataId: null,
    relationTargetFieldMetadataUniversalIdentifier: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    isActive: true,
    overrides: null,
    universalOverrides: null,
  };
};
