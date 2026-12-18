import { useEffect } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { commandMenuItemsSelector } from '@/command-menu-item/states/commandMenuItemsSelector';
import { getFieldsReadByCommandMenuItemRules } from '@/command-menu-item/utils/getFieldsReadByCommandMenuItemRules';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { generateDepthRecordGqlFieldsFromFields } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromFields';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type CommandMenuItemRuleFieldsLoadEffectProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  recordId: string;
};

export const CommandMenuItemRuleFieldsLoadEffect = ({
  objectMetadataItem,
  recordId,
}: CommandMenuItemRuleFieldsLoadEffectProps) => {
  const commandMenuItems = useAtomStateValue(commandMenuItemsSelector);
  const { objectMetadataItems } = useObjectMetadataItems();

  const fieldsReadByRules = getFieldsReadByCommandMenuItemRules({
    commandMenuItems,
    objectMetadataItem,
  });

  const { record } = useFindOneRecord({
    objectNameSingular: objectMetadataItem.nameSingular,
    objectRecordId: recordId,
    recordGqlFields: {
      id: true,
      ...generateDepthRecordGqlFieldsFromFields({
        objectMetadataItems,
        sourceObjectMetadataItem: objectMetadataItem,
        fields: fieldsReadByRules,
        depth: 1,
      }),
    },
    skip: !isNonEmptyArray(fieldsReadByRules),
  });

  const { upsertRecordsInStore } = useUpsertRecordsInStore();

  useEffect(() => {
    if (isDefined(record)) {
      upsertRecordsInStore({ partialRecords: [record] });
    }
  }, [record, upsertRecordsInStore]);

  return null;
};
