import { StandardObjectNameSingular } from 'twenty-shared/types';

import { InboxRecordIndex } from '@/inbox/components/InboxRecordIndex';
import { RecordIndexContainerGater } from '@/object-record/record-index/components/RecordIndexContainerGater';

type RecordIndexPageContentProps = {
  objectNameSingular: string;
};

export const RecordIndexPageContent = ({
  objectNameSingular,
}: RecordIndexPageContentProps) => {
  if (objectNameSingular === StandardObjectNameSingular.InboxThread) {
    return <InboxRecordIndex />;
  }

  return <RecordIndexContainerGater />;
};
