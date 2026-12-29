import { type RecordGqlFields } from 'twenty-shared/types';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getImageIdentifierFieldMetadataItem } from '@/object-metadata/utils/getImageIdentifierFieldMetadataItem';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { hasObjectMetadataItemPositionField } from '@/object-metadata/utils/hasObjectMetadataItemPositionField';
import { useGetRecordFieldLookupTarget } from '@/object-record/record-column-lookup/hooks/useGetRecordFieldLookupTarget';
import { addLookupTargetsToRecordGqlFields } from '@/object-record/record-column-lookup/utils/addLookupTargetsToRecordGqlFields';
import { ScopedRelationAliasesContext } from '@/object-record/record-column-scope/contexts/ScopedRelationAliasesContext';
import { useGetRecordFieldColumnKind } from '@/object-record/record-column-scope/hooks/useGetRecordFieldColumnKind';
import { generateDepthRecordGqlFieldsFromFields } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromFields';
import { visibleRecordFieldsComponentSelector } from '@/object-record/record-field/states/visibleRecordFieldsComponentSelector';
import { CoreRecordReferenceFieldsContext } from '@/object-record/record-field/ui/contexts/CoreRecordReferenceFieldsContext';
import { RecordFieldDisplayOverridesContext } from '@/object-record/record-field/ui/contexts/RecordFieldDisplayOverridesContext';
import { getCoreRecordReferenceFieldsRecordGqlFields } from '@/object-record/record-field/ui/utils/getCoreRecordReferenceFieldsRecordGqlFields';
import { getMatchingRecordFieldDisplayOverrides } from '@/object-record/record-field/ui/utils/getMatchingRecordFieldDisplayOverrides';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';

import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useContext } from 'react';
import { filterDuplicatesById, isDefined } from 'twenty-shared/utils';

type UseRecordsUsefulGqlFields = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  additionalFieldMetadataIds?: Array<string | null | undefined>;
};

export const useRelevantRecordsGqlFields = ({
  objectMetadataItem,
  additionalFieldMetadataIds = [],
}: UseRecordsUsefulGqlFields): RecordGqlFields => {
  const visibleRecordFields = useAtomComponentSelectorValue(
    visibleRecordFieldsComponentSelector,
  );

  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const { fieldMetadataItemByFieldMetadataItemId } =
    useRecordIndexContextOrThrow();

  const { objectMetadataItems } = useObjectMetadataItems();
  const getRecordFieldLookupTarget = useGetRecordFieldLookupTarget();

  const coreRecordReferenceFields = useContext(
    CoreRecordReferenceFieldsContext,
  );

  const recordFieldDisplayOverrides = useContext(
    RecordFieldDisplayOverridesContext,
  );

  const scopedRelationAliases = useContext(ScopedRelationAliasesContext);
  const getRecordFieldColumnKind = useGetRecordFieldColumnKind();

  const visibleRecordFieldMetadataItems = visibleRecordFields
    .filter((field) => getRecordFieldColumnKind(field.id).kind !== 'summary')
    .map(
      (field) =>
        fieldMetadataItemByFieldMetadataItemId[field.fieldMetadataItemId],
    )
    .filter(isDefined);

  const recordFilterFields = currentRecordFilters
    .map((recordFilter) =>
      objectMetadataItem.fields.find(
        (field) => field.id === recordFilter.fieldMetadataId,
      ),
    )
    .filter(isDefined);

  const additionalFieldMetadataItems = additionalFieldMetadataIds
    .filter(isDefined)
    .map(
      (fieldMetadataId) =>
        fieldMetadataItemByFieldMetadataItemId[fieldMetadataId],
    )
    .filter(isDefined);

  const fieldMetadataItemsToUse = [
    ...visibleRecordFieldMetadataItems,
    ...(recordFilterFields ?? []),
    ...additionalFieldMetadataItems,
  ].filter(filterDuplicatesById);

  const allDepthOneGqlFields = addLookupTargetsToRecordGqlFields({
    recordGqlFields: generateDepthRecordGqlFieldsFromFields({
      objectMetadataItems,
      sourceObjectMetadataItem: objectMetadataItem,
      fields: fieldMetadataItemsToUse,
      depth: 1,
    }),
    lookupTargets: visibleRecordFields
      .map((recordField) =>
        getRecordFieldLookupTarget({
          recordField,
          fieldMetadataItem:
            fieldMetadataItemByFieldMetadataItemId[
              recordField.fieldMetadataItemId
            ],
        }),
      )
      .filter(isDefined),
  });

  const coreRecordReferenceFieldsRecordGqlFields =
    getCoreRecordReferenceFieldsRecordGqlFields({
      coreRecordReferenceFields,
      objectNameSingular: objectMetadataItem.nameSingular,
      fieldNames: fieldMetadataItemsToUse.map((field) => field.name),
    });

  const recordFieldDisplayOverridesRecordGqlFields =
    getMatchingRecordFieldDisplayOverrides({
      recordFieldDisplayOverrides,
      objectNameSingular: objectMetadataItem.nameSingular,
      fieldNames: fieldMetadataItemsToUse.map((field) => field.name),
    }).reduce<RecordGqlFields>(
      (recordGqlFields, { additionalRecordGqlFields }) => ({
        ...recordGqlFields,
        ...additionalRecordGqlFields,
      }),
      {},
    );

  const labelIdentifierFieldMetadataItem =
    getLabelIdentifierFieldMetadataItem(objectMetadataItem);
  const imageIdentifierFieldMetadataItem =
    getImageIdentifierFieldMetadataItem(objectMetadataItem);

  const hasPosition = hasObjectMetadataItemPositionField(objectMetadataItem);

  return {
    id: true,
    ...(isDefined(labelIdentifierFieldMetadataItem)
      ? { [labelIdentifierFieldMetadataItem.name]: true }
      : {}),
    ...(isDefined(imageIdentifierFieldMetadataItem)
      ? { [imageIdentifierFieldMetadataItem.name]: true }
      : {}),
    ...(hasPosition ? { position: true } : {}),
    ...allDepthOneGqlFields,
    ...coreRecordReferenceFieldsRecordGqlFields,
    ...recordFieldDisplayOverridesRecordGqlFields,
    ...Object.fromEntries(
      scopedRelationAliases
        .filter(({ isRestricted }) => !isRestricted)
        .map(({ responseKey, relationWithArguments }) => [
          responseKey,
          relationWithArguments,
        ]),
    ),
    createdAt: true,
    updatedAt: true,
    deletedAt: true,
  };
};
