import { InboxRecordIndex } from '@/inbox/components/InboxRecordIndex';
import { RecordIndexContainerGater } from '@/object-record/record-index/components/RecordIndexContainerGater';
import { StandardObjectNameSingular } from 'twenty-shared/types';

type RecordIndexRouteContentProps = {
  objectNameSingular: string;
};

export const RecordIndexRouteContent = ({
  objectNameSingular,
}: RecordIndexRouteContentProps) => {
  if (objectNameSingular === StandardObjectNameSingular.InboxThread) {
    return <InboxRecordIndex />;
  }

  return <RecordIndexContainerGater />;
};
