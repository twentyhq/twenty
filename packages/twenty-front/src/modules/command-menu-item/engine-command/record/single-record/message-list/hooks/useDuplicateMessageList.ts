import { useMetadataErrorHandler } from '@/metadata-error-handler/hooks/useMetadataErrorHandler';
import { useAddDuplicatedRecordToCache } from '@/object-record/cache/hooks/useAddDuplicatedRecordToCache';
import { useMutation } from '@apollo/client/react';
import {
  StandardObjectNameSingular,
  CrudOperationType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { DuplicateMessageListDocument } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

export const useDuplicateMessageList = () => {
  const { t } = useLingui();
  const { addDuplicatedRecordToCache } = useAddDuplicatedRecordToCache({
    objectNameSingular: StandardObjectNameSingular.MessageList,
  });

  const [mutate] = useMutation(DuplicateMessageListDocument);

  const { handleMetadataError } = useMetadataErrorHandler();

  const duplicateMessageList = async (messageListId: string) => {
    try {
      const result = await mutate({
        variables: { id: messageListId },
        update: (cache, { data }) => {
          const record = data?.duplicateMessageList;

          if (!isDefined(record)) {
            return;
          }

          const { memberCount: _memberCount, ...duplicatedListRecord } = record;

          addDuplicatedRecordToCache({
            cache,
            record: duplicatedListRecord,
          });
        },
      });

      return result?.data?.duplicateMessageList;
    } catch (error) {
      handleMetadataError(error, {
        primaryMetadataName: 'objectMetadata',
        operationType: CrudOperationType.CREATE,
        fallbackMessage: t`Failed to duplicate list`,
      });

      return undefined;
    }
  };

  return {
    duplicateMessageList,
  };
};
