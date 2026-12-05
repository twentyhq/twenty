import { isNonEmptyString, isNumber, isObject } from '@sniptt/guards';
import { type MetadataApiClient } from 'twenty-client-sdk/metadata';
import { type RestApiClient } from 'twenty-client-sdk/rest';
import { MAIN_COLOR_NAMES, type ThemeColor } from 'twenty-ui/theme';

import { type ViewCardData } from 'src/front-components/types/view-card-data.type';
import {
  type ViewCardField,
  type ViewCardFieldOption,
  type ViewCardRelationTarget,
} from 'src/front-components/types/view-card-field.type';
import { type ViewCardRecord } from 'src/front-components/types/view-card-record.type';
import { buildViewCardColumns } from 'src/front-components/utils/build-view-card-columns.util';
import { toPlainRecord } from 'src/front-components/utils/to-plain-record.util';

type FindManyRestResponse = {
  data?: Record<string, ViewCardRecord[] | undefined>;
  totalCount?: number;
};

const isThemeColor = (color: unknown): color is ThemeColor =>
  MAIN_COLOR_NAMES.some((colorName) => colorName === color);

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
                color: isThemeColor(option.color) ? option.color : 'gray',
              },
            ]
          : [],
      )
    : [];

const fetchRelationTarget = async ({
  metadataApiClient,
  objectMetadataId,
}: {
  metadataApiClient: MetadataApiClient;
  objectMetadataId: string;
}): Promise<ViewCardRelationTarget> => {
  const { object } = await metadataApiClient.query({
    object: {
      __args: { id: objectMetadataId },
      nameSingular: true,
      labelIdentifierFieldMetadataId: true,
      fieldsList: { id: true, name: true, type: true },
    },
  });

  return {
    objectNameSingular: object.nameSingular,
    labelIdentifierField: object.fieldsList.find(
      (field) => field.id === object.labelIdentifierFieldMetadataId,
    ),
  };
};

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

  if (view === undefined || view === null) {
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
          type: true,
          targetObjectMetadata: { id: true },
        },
      },
    },
  });

  const visibleFieldIds = new Set(
    view.viewFields
      .filter((viewField) => viewField.isVisible)
      .map((viewField) => viewField.fieldMetadataId),
  );
  const relationTargetObjectMetadataIds = [
    ...new Set(
      object.fieldsList.flatMap((field) =>
        visibleFieldIds.has(field.id) && isObject(field.relation)
          ? [field.relation.targetObjectMetadata.id]
          : [],
      ),
    ),
  ];

  const [relationTargets, response] = await Promise.all([
    Promise.all(
      relationTargetObjectMetadataIds.map(
        async (objectMetadataId) =>
          [
            objectMetadataId,
            await fetchRelationTarget({ metadataApiClient, objectMetadataId }),
          ] as const,
      ),
    ).then((entries) => new Map(entries)),
    restApiClient.get<FindManyRestResponse>(`/rest/${object.namePlural}`, {
      query: { view_id: viewId, limit, depth: 1 },
    }),
  ]);

  const fields: ViewCardField[] = object.fieldsList.map((field) => ({
    id: field.id,
    name: field.name,
    label: field.label,
    type: field.type,
    options: toFieldOptions(field.options),
    settings: toPlainRecord(field.settings),
    relationType: field.relation?.type,
    relationTarget: isObject(field.relation)
      ? relationTargets.get(field.relation.targetObjectMetadata.id)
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
