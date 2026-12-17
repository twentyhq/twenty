import { type SelectInputOption } from '../types/SelectInputOption';

export const SELECT_INPUT_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent', disabled: true },
] as const satisfies readonly SelectInputOption[];
