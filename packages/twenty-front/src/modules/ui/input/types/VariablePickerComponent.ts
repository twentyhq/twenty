import { type FC } from 'react';
import { type VariableSelection } from '@/ui/input/types/VariableSelection';

export type VariablePickerComponent = FC<{
  instanceId: string;
  disabled?: boolean;
  multiline?: boolean;
  onVariableSelect: (variableSelection: VariableSelection) => void;
  shouldDisplayRecordObjects?: boolean;
  shouldDisplayRecordFields?: boolean;
  shouldDisplayRecordLists?: boolean;
  objectNameSingularsToSelect?: string[];
}>;
