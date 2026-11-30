import { createContext } from 'react';

export type CoreWorkflowReadOnlyVersionOnScreen = {
  coreWorkflowId: string;
  coreWorkflowVersionId: string;
};

export const CoreWorkflowReadOnlyVersionOnScreenContext = createContext<
  CoreWorkflowReadOnlyVersionOnScreen | undefined
>(undefined);
