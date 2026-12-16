import { INBOX_THREAD_CORE_RECORD_REFERENCE_FIELDS } from '@/inbox/constants/InboxThreadCoreRecordReferenceFields';
import { WORKFLOW_RUN_CORE_RECORD_REFERENCE_FIELDS } from '@/object-core/workflows/constants/WorkflowRunCoreRecordReferenceFields';
import { type CoreRecordReferenceField } from '@/object-record/record-field/ui/types/CoreRecordReferenceField';

export const CORE_RECORD_REFERENCE_FIELDS: CoreRecordReferenceField[] = [
  ...WORKFLOW_RUN_CORE_RECORD_REFERENCE_FIELDS,
  ...INBOX_THREAD_CORE_RECORD_REFERENCE_FIELDS,
];
