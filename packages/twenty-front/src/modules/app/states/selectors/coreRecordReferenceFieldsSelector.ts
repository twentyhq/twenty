import { inboxNamesByLegacyNameSelector } from '@/ai-chat/states/selectors/inboxNamesByLegacyNameSelector';
import { getInboxThreadCoreRecordReferenceFields } from '@/inbox/utils/getInboxThreadCoreRecordReferenceFields';
import { WORKFLOW_RUN_CORE_RECORD_REFERENCE_FIELDS } from '@/object-core/workflows/constants/WorkflowRunCoreRecordReferenceFields';
import { type CoreRecordReferenceField } from '@/object-record/record-field/ui/types/CoreRecordReferenceField';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const coreRecordReferenceFieldsSelector = createAtomSelector<
  CoreRecordReferenceField[]
>({
  key: 'coreRecordReferenceFieldsSelector',
  get: ({ get }) => [
    ...WORKFLOW_RUN_CORE_RECORD_REFERENCE_FIELDS,
    ...getInboxThreadCoreRecordReferenceFields(
      get(inboxNamesByLegacyNameSelector).agentChatThread,
    ),
  ],
});
