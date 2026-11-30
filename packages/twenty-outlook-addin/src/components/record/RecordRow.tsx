import { IconChevronRight } from 'twenty-ui/icon';

import { type RecordSummary } from '../../types/RecordSummary';
import { RecordAvatar } from './RecordAvatar';

type RecordRowProps = {
  record: RecordSummary;
  onOpen: (record: RecordSummary) => void;
};

export const RecordRow = ({ record, onOpen }: RecordRowProps) => (
  <button type="button" className="record-row" onClick={() => onOpen(record)}>
    <RecordAvatar record={record} size="md" />
    <span className="record-row-text">
      <span className="record-row-label">{record.label}</span>
      <span className="record-row-type muted">{record.objectLabel}</span>
    </span>
    <IconChevronRight size={14} className="record-row-chevron" />
  </button>
);
