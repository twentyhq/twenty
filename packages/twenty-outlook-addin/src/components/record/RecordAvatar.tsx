import { Avatar } from 'twenty-ui/primitives/data-display';
import { getAvatarInitial } from 'twenty-ui/utilities';

import { type RecordSummary } from '../../types/RecordSummary';

type RecordAvatarProps = {
  record: Pick<RecordSummary, 'imageUrl' | 'label' | 'objectName'>;
  size: 'md' | 'xl';
};

export const RecordAvatar = ({ record, size }: RecordAvatarProps) => (
  <Avatar
    src={record.imageUrl}
    name={record.label}
    colorSeed={getAvatarInitial(record.label)}
    size={size}
    shape={record.objectName === 'person' ? 'circle' : 'square'}
  />
);
