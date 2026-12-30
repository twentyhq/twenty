import { MessageThreadSidePanelTitle } from '@/activities/emails/components/MessageThreadSidePanelTitle';
import { RecordBreadcrumb } from '@/object-record/record-show/components/RecordBreadcrumb';
import { RecordIdentifierBarTitle } from '@/object-record/record-show/components/RecordIdentifierBarTitle';
import { RecordShowPageHeaderRecordTitle } from '@/object-record/record-show/components/RecordShowPageHeaderRecordTitle';
import { type RecordShowPageHeaderTitleMode } from '@/object-record/record-show/types/RecordShowPageHeaderTitleMode';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { StandardObjectNameSingular } from 'twenty-shared/types';

type RecordShowPageHeaderProps = {
  objectNameSingular: string;
  objectRecordId: string;
  title?: React.ReactNode;
  titleMode?: RecordShowPageHeaderTitleMode;
  titleAccessory?: React.ReactNode;
  isRecordIdentifierBarHidden?: boolean;
  children?: React.ReactNode;
};

type RecordShowPageMainHeaderProps = RecordShowPageHeaderProps;
type RecordShowPagePanelHeaderProps = Omit<
  RecordShowPageHeaderProps,
  'children' | 'titleMode' | 'isRecordIdentifierBarHidden'
>;

const RecordShowPageMainHeader = ({
  objectNameSingular,
  objectRecordId,
  title,
  titleMode = 'breadcrumb',
  titleAccessory,
  isRecordIdentifierBarHidden = false,
  children,
}: RecordShowPageMainHeaderProps) => {
  if (titleMode === 'record-title') {
    return (
      <PageCardHeader
        title={
          <>
            {title ?? (
              <RecordShowPageHeaderRecordTitle
                objectNameSingular={objectNameSingular}
                objectRecordId={objectRecordId}
              />
            )}
            {titleAccessory}
          </>
        }
        actionButton={children}
      />
    );
  }

  return (
    <PageCardHeader
      breadcrumb={
        <RecordBreadcrumb
          objectNameSingular={objectNameSingular}
          objectRecordId={objectRecordId}
          isRecordIdentifierBarHidden={isRecordIdentifierBarHidden}
        />
      }
      actionButton={children}
    />
  );
};

const RecordShowPagePanelHeader = ({
  objectNameSingular,
  objectRecordId,
  title,
  titleAccessory,
}: RecordShowPagePanelHeaderProps) => {
  const recordTitle = title ?? (
    <RecordIdentifierBarTitle
      objectNameSingular={objectNameSingular}
      objectRecordId={objectRecordId}
      variant="side-panel"
      recordLinkSurface="main"
    />
  );

  return (
    <PageCardHeader
      title={
        <>
          {objectNameSingular === StandardObjectNameSingular.MessageThread ? (
            <MessageThreadSidePanelTitle
              messageThreadId={objectRecordId}
              emailThreadTitle={recordTitle}
            />
          ) : (
            recordTitle
          )}
          {titleAccessory}
        </>
      }
    />
  );
};

export const RecordShowPageHeader = ({
  objectNameSingular,
  objectRecordId,
  title,
  titleMode,
  titleAccessory,
  isRecordIdentifierBarHidden,
  children,
}: RecordShowPageHeaderProps) => {
  const workspaceSurface = useWorkspaceSurface();

  return workspaceSurface.type === 'side-panel' ? (
    <RecordShowPagePanelHeader
      objectNameSingular={objectNameSingular}
      objectRecordId={objectRecordId}
      title={title}
      titleAccessory={titleAccessory}
    />
  ) : (
    <RecordShowPageMainHeader
      objectNameSingular={objectNameSingular}
      objectRecordId={objectRecordId}
      title={title}
      titleMode={titleMode}
      titleAccessory={titleAccessory}
      isRecordIdentifierBarHidden={isRecordIdentifierBarHidden}
    >
      {children}
    </RecordShowPageMainHeader>
  );
};
