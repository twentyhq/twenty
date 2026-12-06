import { openSidePanelPage, SidePanelPages } from 'twenty-sdk/front-component';
import { Avatar, Chip } from 'twenty-ui/primitives/data-display';

import { type ViewCardRecordChip as ViewCardRecordChipValue } from 'src/front-components/types/view-card-record-chip.type';

type ViewCardRecordChipProps = {
  record: ViewCardRecordChipValue;
  variant: 'soft' | 'plain';
};

export const ViewCardRecordChip = ({
  record,
  variant,
}: ViewCardRecordChipProps) => {
  // ViewRecord follows the object's "open record in" setting, like native chips
  const handleClick = () => {
    void openSidePanelPage({
      page: SidePanelPages.ViewRecord,
      objectNameSingular: record.objectNameSingular,
      recordId: record.recordId,
    });
  };

  return (
    <Chip
      render={<button type="button" />}
      onClick={handleClick}
      variant={variant}
      startElement={
        <Avatar
          name={record.label}
          colorSeed={record.recordId}
          // Matches the avatar shapes of Twenty's record chips
          shape={
            record.objectNameSingular === 'person' ||
            record.objectNameSingular === 'workspaceMember'
              ? 'circle'
              : 'square'
          }
          size="sm"
        />
      }
    >
      {record.label}
    </Chip>
  );
};
