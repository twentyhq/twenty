import { type ViewCardFieldOption } from 'src/front-components/types/view-card-field-option.type';
import { type ViewCardLink } from 'src/front-components/types/view-card-link.type';
import { type ViewCardRecordChip } from 'src/front-components/types/view-card-record-chip.type';

export type FieldDisplayValue =
  | { kind: 'empty' }
  | { kind: 'text'; text: string }
  | { kind: 'boolean'; value: boolean }
  | { kind: 'links'; links: ViewCardLink[] }
  | { kind: 'tags'; tags: Omit<ViewCardFieldOption, 'value'>[] }
  | { kind: 'records'; records: ViewCardRecordChip[] }
  | { kind: 'rating'; value: number; maximum: number };
