import { memo, type ReactNode, useContext } from 'react';

import { ObjectRecordShowPageBreadcrumb } from '@/object-record/record-show/components/ObjectRecordShowPageBreadcrumb';
import { SecondPaneRecordBreadcrumb } from '@/object-record/record-show/components/SecondPaneRecordBreadcrumb';
import { PaneContext } from '@/pane-page/contexts/PaneContext';

type RecordBreadcrumbProps = {
  objectNameSingular: string;
  objectRecordId: string;
  title?: ReactNode;
};

export const RecordBreadcrumb = memo(
  ({ objectNameSingular, objectRecordId, title }: RecordBreadcrumbProps) => {
    const pane = useContext(PaneContext);

    if (pane?.panePosition === 'second') {
      return (
        <SecondPaneRecordBreadcrumb
          objectNameSingular={objectNameSingular}
          objectRecordId={objectRecordId}
          title={title}
        />
      );
    }

    return (
      <ObjectRecordShowPageBreadcrumb
        objectNameSingular={objectNameSingular}
        objectRecordId={objectRecordId}
        title={title}
      />
    );
  },
);
