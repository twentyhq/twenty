import { MessageThreadSidePanelTitle } from '@/activities/emails/components/MessageThreadSidePanelTitle';
import { getObjectMetadataIdentifierFields } from '@/object-metadata/utils/getObjectMetadataIdentifierFields';
import { ObjectRecordShowPageBreadcrumb } from '@/object-record/record-show/components/ObjectRecordShowPageBreadcrumb';
import { RecordIdentifierBarTitle } from '@/object-record/record-show/components/RecordIdentifierBarTitle';
import { RecordShowPageHeaderRecordTitle } from '@/object-record/record-show/components/RecordShowPageHeaderRecordTitle';
import { type RecordShowPageHeaderTitleMode } from '@/object-record/record-show/types/RecordShowPageHeaderTitleMode';
import { useRecordShowPagePagination } from '@/object-record/record-show/hooks/useRecordShowPagePagination';
import { SplitViewOtherPaneToggle } from '@/object-record/record-split-view/components/SplitViewOtherPaneToggle';
import { SplitViewPaneTrail } from '@/object-record/record-split-view/components/SplitViewPaneTrail';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { StandardObjectNameSingular } from 'twenty-shared/types';

type RecordShowPageHeaderProps = {
  objectNameSingular: string;
  objectRecordId: string;
  title?: React.ReactNode;
  titleMode?: RecordShowPageHeaderTitleMode;
  titlePrefix?: React.ReactNode;
  titleAccessory?: React.ReactNode;
  children?: React.ReactNode;
};

type RecordShowPageMainHeaderProps = RecordShowPageHeaderProps;
type RecordShowPagePanelHeaderProps = Omit<
  RecordShowPageHeaderProps,
  'children' | 'titleMode' | 'titlePrefix'
>;

const RecordShowPageMainHeader = ({
  objectNameSingular,
  objectRecordId,
  title,
  titleMode = 'breadcrumb',
  titlePrefix,
  titleAccessory,
  children,
}: RecordShowPageMainHeaderProps) => {
  const { objectMetadataItem } = useRecordShowPagePagination(
    objectNameSingular,
    objectRecordId,
  );

  const { labelIdentifierFieldMetadataItem } =
    getObjectMetadataIdentifierFields({ objectMetadataItem });

  if (titleMode === 'record-title') {
    return (
      <PageCardHeader
        title={
          <>
            <SplitViewOtherPaneToggle />
            <SplitViewPaneTrail />
            {titlePrefix}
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
        <>
          <SplitViewOtherPaneToggle />
          <ObjectRecordShowPageBreadcrumb
            objectNameSingular={objectNameSingular}
            objectRecordId={objectRecordId}
            objectLabel={objectMetadataItem.labelPlural}
            labelIdentifierFieldMetadataItem={labelIdentifierFieldMetadataItem}
          />
        </>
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
  titlePrefix,
  titleAccessory,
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
      titlePrefix={titlePrefix}
      titleAccessory={titleAccessory}
    >
      {children}
    </RecordShowPageMainHeader>
  );
};
