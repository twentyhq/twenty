import { isNonEmptyString, isNumber, isObject, isString } from '@sniptt/guards';
import { type MetadataApiClient } from 'twenty-client-sdk/metadata';
import { type RestApiClient } from 'twenty-client-sdk/rest';
import { isDefined } from 'twenty-sdk/utils';
import { parseThemeColor } from 'twenty-ui/utilities';

import { type ViewCardData } from 'src/front-components/types/view-card-data.type';
import { type ViewCardField } from 'src/front-components/types/view-card-field.type';
import { type ViewCardFieldOption } from 'src/front-components/types/view-card-field-option.type';
import { type ViewCardRecord } from 'src/front-components/types/view-card-record.type';
import { type ViewCardRelationTarget } from 'src/front-components/types/view-card-relation-target.type';
import { buildViewCardColumns } from 'src/front-components/utils/build-view-card-columns.util';
import { toPlainRecord } from 'src/front-components/utils/to-plain-record.util';

type FindManyRestResponse = {
  data?: Record<string, ViewCardRecord[] | undefined>;
  totalCount?: number;
};

const toFieldOptions = (options: unknown): ViewCardFieldOption[] =>
  Array.isArray(options)
    ? options.flatMap((option) =>
        isObject(option) &&
        isNonEmptyString(option.value) &&
        isNonEmptyString(option.label)
          ? [
              {
                value: option.value,
                label: option.label,
                color: parseThemeColor(
                  isString(option.color) ? option.color : undefined,
                ),
              },
            ]
          : [],
      )
    : [];

const toRelationTarget = (targetObjectMetadata: {
  nameSingular: string;
  labelIdentifierFieldMetadataId?: string | null;
  fieldsList: Pick<ViewCardField, 'id' | 'name' | 'type'>[];
}): ViewCardRelationTarget => ({
  objectNameSingular: targetObjectMetadata.nameSingular,
  labelIdentifierField: targetObjectMetadata.fieldsList.find(
    (field) => field.id === targetObjectMetadata.labelIdentifierFieldMetadataId,
  ),
});

// The view's records come back filtered, searched and sorted by the server, as the record table shows them
export const fetchViewCardData = async ({
  viewId,
  limit,
  metadataApiClient,
  restApiClient,
}: {
  viewId: string;
  limit: number;
  metadataApiClient: MetadataApiClient;
  restApiClient: RestApiClient;
}): Promise<ViewCardData | undefined> => {
  const { getView: view } = await metadataApiClient.query({
    getView: {
      __args: { id: viewId },
      name: true,
      objectMetadataId: true,
      viewFields: {
        fieldMetadataId: true,
        isVisible: true,
        position: true,
        size: true,
      },
    },
  });

  if (!isDefined(view)) {
    return undefined;
  }

  const { object } = await metadataApiClient.query({
    object: {
      __args: { id: view.objectMetadataId },
      nameSingular: true,
      namePlural: true,
      labelPlural: true,
      labelIdentifierFieldMetadataId: true,
      fieldsList: {
        id: true,
        name: true,
        label: true,
        type: true,
        options: true,
        settings: true,
        relation: {
          targetObjectMetadata: {
            nameSingular: true,
            labelIdentifierFieldMetadataId: true,
            fieldsList: { id: true, name: true, type: true },
          },
        },
      },
    },
  });

  const response = await restApiClient.get<FindManyRestResponse>(
    `/rest/${object.namePlural}`,
    { query: { view_id: viewId, limit, depth: 1 } },
  );

  const fields: ViewCardField[] = object.fieldsList.map((field) => ({
    id: field.id,
    name: field.name,
    label: field.label,
    type: field.type,
    options: toFieldOptions(field.options),
    settings: toPlainRecord(field.settings),
    relationTarget: isDefined(field.relation)
      ? toRelationTarget(field.relation.targetObjectMetadata)
      : undefined,
  }));

  return {
    viewId,
    viewName: view.name,
    objectNameSingular: object.nameSingular,
    objectNamePlural: object.namePlural,
    objectLabelPlural: object.labelPlural,
    columns: buildViewCardColumns({
      viewFields: view.viewFields,
      fields,
      labelIdentifierFieldMetadataId:
        object.labelIdentifierFieldMetadataId ?? undefined,
    }),
    records: response.data?.[object.namePlural] ?? [],
    totalCount: isNumber(response.totalCount) ? response.totalCount : 0,
  };
};
