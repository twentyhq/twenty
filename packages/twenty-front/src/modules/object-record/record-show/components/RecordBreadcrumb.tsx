import { memo, useContext } from 'react';

import { ObjectRecordShowPageBreadcrumb } from '@/object-record/record-show/components/ObjectRecordShowPageBreadcrumb';
import { SecondPaneRecordBreadcrumb } from '@/object-record/record-show/components/SecondPaneRecordBreadcrumb';
import { PaneContext } from '@/pane-page/contexts/PaneContext';

type RecordBreadcrumbProps = {
  objectNameSingular: string;
  objectRecordId: string;
  isRecordIdentifierBarHidden: boolean;
};

export const RecordBreadcrumb = memo(
  ({
    objectNameSingular,
    objectRecordId,
    isRecordIdentifierBarHidden,
  }: RecordBreadcrumbProps) => {
    const pane = useContext(PaneContext);

    if (pane?.panePosition === 'second') {
      return (
        <SecondPaneRecordBreadcrumb
          objectNameSingular={objectNameSingular}
          objectRecordId={objectRecordId}
          isRecordIdentifierBarHidden={isRecordIdentifierBarHidden}
        />
      );
    }

    return (
      <ObjectRecordShowPageBreadcrumb
        objectNameSingular={objectNameSingular}
        objectRecordId={objectRecordId}
        isRecordIdentifierBarHidden={isRecordIdentifierBarHidden}
      />
    );
  },
);
