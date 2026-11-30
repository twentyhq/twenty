import { isDefined } from 'twenty-shared/utils';
import { type RecordFieldValue } from '../../types/RecordDetails';
import { type RecordSummary } from '../../types/RecordSummary';
import { FieldIcon } from './FieldIcon';
import { RecordChip } from './RecordChip';

type RecordFieldRowProps = {
  field: RecordFieldValue;
  onOpenRecord: (record: RecordSummary) => void;
};

export const RecordFieldRow = ({
  field,
  onOpenRecord,
}: RecordFieldRowProps) => (
  <div className="record-field-row">
    <div className="record-field-label">
      <FieldIcon iconName={field.icon} />
      <span>{field.label}</span>
    </div>
    <div className="record-field-value">
      {!isDefined(field.linkedRecord) ? (
        field.value
      ) : (
        <RecordChip record={field.linkedRecord} onOpen={onOpenRecord} />
      )}
    </div>
  </div>
);
