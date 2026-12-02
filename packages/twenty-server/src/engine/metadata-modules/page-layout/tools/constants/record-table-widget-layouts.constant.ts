import { type ViewType } from 'twenty-shared/types';

export const RECORD_TABLE_WIDGET_LAYOUTS = [
  'TABLE',
  'KANBAN',
  'LIST',
  'CALENDAR',
] as const satisfies readonly `${ViewType}`[];
