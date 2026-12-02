import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type AgentChatThreadInboxStatus } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { type RecordPermissionsDto } from '~/generated-metadata/graphql';

export const getCommandMenuSelectedRecords = ({
  storedSelectedRecords,
  recordPermissionsByRecordId,
  inboxThreadStatusByThreadId,
}: {
  storedSelectedRecords: ObjectRecord[];
  recordPermissionsByRecordId: Record<string, RecordPermissionsDto>;
  inboxThreadStatusByThreadId: Record<string, AgentChatThreadInboxStatus>;
}) => {
  return storedSelectedRecords.map((record): ObjectRecord => ({
    ...record,
    ...(isDefined(recordPermissionsByRecordId[record.id]) && {
      recordPermissions: recordPermissionsByRecordId[record.id],
    }),
    ...(isDefined(inboxThreadStatusByThreadId[record.id]) && {
      inboxStatus: inboxThreadStatusByThreadId[record.id],
    }),
  }));
};
