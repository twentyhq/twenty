import { getChipLabel } from '@/ui/field/display/utils/getChipLabel';
import { getLinkToShowPage } from '@/object-metadata/utils/getLinkToShowPage';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { RecordInboxThreadAvatar } from '@/object-record/components/RecordInboxThreadAvatar';
import { useRecordChipData } from '@/object-record/hooks/useRecordChipData';
import { useOpenRecordShowPage } from '@/object-record/record-index/hooks/useOpenRecordShowPage';
import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { LinkChip } from '@/ui/navigation/link/components/LinkChip/LinkChip';
import { type TriggerEventType } from '@/ui/navigation/types/TriggerEventType';
import { type MouseEvent } from 'react';
import { StandardObjectNameSingular, OpenRecordIn } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Chip, type ChipSize } from 'twenty-ui/primitives/data-display';

type RecordChipProps = {
  objectNameSingular: string;
  record: ObjectRecord;
  variant?: 'soft' | 'ghost';
  forceDisableClick?: boolean;
  isBold?: boolean;
  maxWidth?: number;
  to?: string | undefined;
  size?: ChipSize;
  isLabelHidden?: boolean;
  isIconHidden?: boolean;
  triggerEvent?: TriggerEventType;
  onClick?: (event: MouseEvent) => void;
};

export const RecordChip = ({
  objectNameSingular,
  record,
  variant,
  isBold = false,
  maxWidth,
  to,
  size,
  forceDisableClick = false,
  isLabelHidden = false,
  isIconHidden = false,
  triggerEvent = 'MOUSE_DOWN',
  onClick,
}: RecordChipProps) => {
  const { recordChipData } = useRecordChipData({
    objectNameSingular,
    record,
  });

  const { text: label, content } = getChipLabel(recordChipData.name);

  const recordAvatar = <RecordAvatar recordChipData={recordChipData} />;
  const avatar =
    objectNameSingular === StandardObjectNameSingular.InboxThread ? (
      <RecordInboxThreadAvatar recordId={record.id} fallback={recordAvatar} />
    ) : (
      recordAvatar
    );

  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const { openRecordShowPage } = useOpenRecordShowPage();

  const openRecordIn = useResolveOpenRecordIn(objectNameSingular);

  // TODO temporary until we create a record show page for Workspaces members

  if (
    forceDisableClick ||
    objectNameSingular === StandardObjectNameSingular.WorkspaceMember
  ) {
    return (
      <Chip
        weight={isBold ? 'medium' : 'regular'}
        size={size}
        maxWidth={maxWidth}
        variant="plain"
        startElement={isIconHidden ? null : avatar}
      >
        {isLabelHidden ? undefined : content}
      </Chip>
    );
  }

  const recordShowPagePath =
    to ?? getLinkToShowPage(objectNameSingular, record);

  const getRecordChipClickHandler = () => {
    if (isDefined(onClick)) {
      return onClick;
    }

    if (openRecordIn === OpenRecordIn.SIDE_PANEL) {
      return () =>
        openRecordInSidePanel({ recordId: record.id, objectNameSingular });
    }

    if (openRecordIn === OpenRecordIn.SPLIT_VIEW && !isDefined(to)) {
      return () => openRecordShowPage({ recordShowPagePath, openRecordIn });
    }
  };

  return (
    <LinkChip
      size={size}
      maxWidth={maxWidth}
      weight={isBold ? 'medium' : 'regular'}
      aria-label={isLabelHidden ? label : undefined}
      startElement={isIconHidden ? null : avatar}
      variant={variant === 'ghost' ? 'plain' : (variant ?? 'soft')}
      clickable={variant !== 'ghost'}
      to={recordShowPagePath}
      onClick={getRecordChipClickHandler()}
      triggerEvent={triggerEvent}
    >
      {isLabelHidden ? undefined : content}
    </LinkChip>
  );
};
