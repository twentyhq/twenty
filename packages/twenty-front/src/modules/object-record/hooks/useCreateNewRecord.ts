import { OpenRecordIn } from 'twenty-shared/types';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { useBuildRecordInputFromRLSPredicates } from '@/object-record/hooks/useBuildRecordInputFromRLSPredicates';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import { useRecordOpeningDestination } from '@/object-record/hooks/useRecordOpeningDestination';
import { useOpenRecord } from '@/object-record/hooks/useOpenRecord';
import { useRecordCreationForm } from '@/object-record/record-form/hooks/useRecordCreationForm';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type OnRecordCreated } from '@/object-record/types/OnRecordCreated';
import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';

type UseCreateNewRecordProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  buildRecordInput?: () => Partial<ObjectRecord>;
  onRecordCreated?: OnRecordCreated;
};

export const useCreateNewRecord = ({
  objectMetadataItem,
  buildRecordInput,
  onRecordCreated,
}: UseCreateNewRecordProps) => {
  const store = useStore();

  const openRecord = useOpenRecord(objectMetadataItem);
  const openRecordIn = useRecordOpeningDestination(
    objectMetadataItem.nameSingular,
  );

  const { closeSidePanelMenu } = useCloseSidePanelMenu();

  const { createOneRecord } = useCreateOneRecord({
    objectNameSingular: objectMetadataItem.nameSingular,
    shouldMatchRootQueryFilter: true,
  });

  const { upsertRecordsInStore } = useUpsertRecordsInStore();

  const { requestRecordCreation } = useRecordCreationForm();

  const { buildRecordInputFromRLSPredicates } =
    useBuildRecordInputFromRLSPredicates({
      objectMetadataItem,
    });

  const createRecord = useCallback(
    async (recordInput?: Partial<ObjectRecord>) => {
      const recordId = v4();
      const recordInputFromRLSPredicates = buildRecordInputFromRLSPredicates();
      const additionalRecordInput = buildRecordInput?.();

      const mergedRecordInput = {
        ...recordInputFromRLSPredicates,
        ...additionalRecordInput,
        ...recordInput,
      };

      const createdRecord = await createOneRecord({
        id: recordId,
        ...mergedRecordInput,
      });

      return createdRecord;
    },
    [buildRecordInputFromRLSPredicates, buildRecordInput, createOneRecord],
  );

  const createAndStoreRecord = useCallback(
    async (recordInput?: Partial<ObjectRecord>) => {
      const createdRecord = await createRecord(recordInput);

      onRecordCreated?.({ record: createdRecord, recordInput });
      upsertRecordsInStore({ partialRecords: [createdRecord] });

      return createdRecord;
    },
    [createRecord, onRecordCreated, upsertRecordsInStore],
  );

  const createNewRecord = useCallback(
    async (recordInput?: Partial<ObjectRecord>) => {
      let submittedRecordInput = recordInput;

      const createdRecord = await requestRecordCreation({
        objectMetadataItem,
        initialDraftRecord: {
          ...buildRecordInputFromRLSPredicates(),
          ...buildRecordInput?.(),
          ...recordInput,
        },
        createRecord: (draftRecord) => {
          submittedRecordInput = { ...recordInput, ...draftRecord };
          return createAndStoreRecord(submittedRecordInput);
        },
      });

      if (!isDefined(createdRecord)) {
        return;
      }

      const recordId = createdRecord.id;

      const labelIdentifierFieldMetadataItem =
        getLabelIdentifierFieldMetadataItem(objectMetadataItem);

      const shouldOpenLabelIdentifierInEditMode =
        !isDefined(labelIdentifierFieldMetadataItem) ||
        !isDefined(
          submittedRecordInput?.[
            getFieldMetadataItemGqlFieldName(labelIdentifierFieldMetadataItem)
          ],
        );

      if (
        openRecordIn !== OpenRecordIn.SIDE_PANEL &&
        shouldOpenLabelIdentifierInEditMode &&
        isDefined(labelIdentifierFieldMetadataItem)
      ) {
        store.set(newRecordTitleCellToOpenState.atom, {
          recordId,
          fieldName: labelIdentifierFieldMetadataItem.name,
        });
      }

      if (openRecordIn !== OpenRecordIn.SIDE_PANEL) {
        closeSidePanelMenu();
      }

      openRecord({
        openRecordIn,
        recordId,
        isNewRecord: shouldOpenLabelIdentifierInEditMode,
      });

      return createdRecord;
    },
    [
      buildRecordInputFromRLSPredicates,
      buildRecordInput,
      createAndStoreRecord,
      store,
      openRecord,
      openRecordIn,
      objectMetadataItem,
      closeSidePanelMenu,
      requestRecordCreation,
    ],
  );

  return {
    createNewRecord,
  };
};
