import { type VariableSelection } from '@/ui/input/types/VariableSelection';

export type WorkflowVariableStepSelection = {
  stepId: string;
  path?: string[];
};

export type WorkflowVariableSelection = VariableSelection & {
  stepId: string;
  isFullRecord: boolean;
};
