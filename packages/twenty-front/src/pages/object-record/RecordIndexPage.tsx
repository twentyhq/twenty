import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { ObjectViewsLoadEffect } from '@/views/components/ObjectViewsLoadEffect';
import { RecordIndexPageContent } from '@/object-record/record-index/components/RecordIndexPageContent';

export const RecordIndexPage = () => {
  const contextStoreCurrentObjectMetadataItemId = useAtomComponentStateValue(
    contextStoreCurrentObjectMetadataItemIdComponentState,
  );

  return (
    <>
      <ObjectViewsLoadEffect
        objectMetadataIds={[contextStoreCurrentObjectMetadataItemId]}
      />
      <RecordIndexPageContent />
    </>
  );
};
