import { aiChatThreadInboxStatusFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadInboxStatusFamilySelector';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const recordListRowIsShownAsReadFamilySelector =
  createAtomFamilySelector({
    key: 'recordListRowIsShownAsReadFamilySelector',
    get:
      ({
        objectNameSingular,
        recordId,
      }: {
        objectNameSingular: string;
        recordId: string;
      }) =>
      ({ get }) => {
        if (objectNameSingular !== StandardObjectNameSingular.AgentChatThread) {
          return false;
        }

        const isInboxThreadDeleted = isDefined(
          get(recordStoreFamilyState, recordId)?.deletedAt,
        );

        return (
          isInboxThreadDeleted ||
          !get(aiChatThreadInboxStatusFamilySelector, recordId).isUnread
        );
      },
  });
