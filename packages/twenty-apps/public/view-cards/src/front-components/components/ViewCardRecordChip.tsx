import { Avatar, Chip } from 'twenty-ui/primitives/data-display';

import { type ViewCardRecordChip as ViewCardRecordChipValue } from 'src/front-components/types/view-card-record-chip.type';
import { getRecordAvatarShape } from 'src/front-components/utils/get-record-avatar-shape.util';
import { openRecord } from 'src/front-components/utils/open-record.util';

type ViewCardRecordChipProps = {
  record: ViewCardRecordChipValue;
  variant: 'soft' | 'plain';
};

export const ViewCardRecordChip = ({
  record,
  variant,
}: ViewCardRecordChipProps) => {
  const handleClick = () => {
    void openRecord({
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
          shape={getRecordAvatarShape(record.objectNameSingular)}
          size="sm"
        />
      }
    >
      {record.label}
    </Chip>
  );
};
