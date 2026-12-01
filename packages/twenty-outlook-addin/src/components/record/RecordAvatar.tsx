import { Avatar } from 'twenty-ui/primitives/data-display';

import { type RecordSummary } from '../../types/RecordSummary';

type RecordAvatarProps = {
  record: Pick<RecordSummary, 'id' | 'imageUrl' | 'label' | 'objectName'>;
  size: 'md' | 'xl';
};

export const RecordAvatar = ({ record, size }: RecordAvatarProps) => (
  <Avatar
    src={record.imageUrl}
    name={record.label}
    colorSeed={record.id}
    size={size}
    shape={record.objectName === 'person' ? 'circle' : 'square'}
  />
);
