import { Avatar } from 'twenty-ui/primitives/data-display';
import { getAvatarInitial } from 'twenty-ui/utilities';

import { type RecordSummary } from '../../types/RecordSummary';

type RecordChipProps = {
  record: RecordSummary;
  onOpen: (record: RecordSummary) => void;
};

export const RecordChip = ({ record, onOpen }: RecordChipProps) => (
  <button type="button" className="record-chip" onClick={() => onOpen(record)}>
    <Avatar
      src={record.imageUrl}
      name={record.label}
      colorSeed={getAvatarInitial(record.label)}
      size="xs"
      shape={record.objectName === 'person' ? 'circle' : 'rounded-square'}
    />
    <span>{record.label}</span>
  </button>
);
