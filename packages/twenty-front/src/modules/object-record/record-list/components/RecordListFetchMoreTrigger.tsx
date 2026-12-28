import { recordUpdatesBeingSavedCountState } from '@/object-record/states/recordUpdatesBeingSavedCountState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { styled } from '@linaria/react';
import { useInView } from 'react-intersection-observer';

const StyledFetchMoreTrigger = styled.div`
  height: 0;
`;

type RecordListFetchMoreTriggerProps = {
  isListEmpty: boolean;
  fetchMoreRecords: () => void;
};

export const RecordListFetchMoreTrigger = ({
  isListEmpty,
  fetchMoreRecords,
}: RecordListFetchMoreTriggerProps) => {
  const recordUpdatesBeingSavedCount = useAtomStateValue(
    recordUpdatesBeingSavedCountState,
  );
  const shouldWaitForSaveThatMayHaveEmptiedList =
    isListEmpty && recordUpdatesBeingSavedCount > 0;

  const { ref: fetchMoreRef } = useInView({
    skip: shouldWaitForSaveThatMayHaveEmptiedList,
    onChange: (inView) => {
      if (inView) {
        fetchMoreRecords();
      }
    },
  });

  return <StyledFetchMoreTrigger ref={fetchMoreRef} />;
};
