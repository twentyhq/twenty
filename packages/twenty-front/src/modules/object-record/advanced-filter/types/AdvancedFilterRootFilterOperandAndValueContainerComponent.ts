import { type ComponentType, type ReactNode } from 'react';

export type AdvancedFilterRootFilterOperandAndValueContainerComponent =
  ComponentType<{
    recordFilterId: string;
    operandSelect: ReactNode;
    valueInput: ReactNode;
  }>;
