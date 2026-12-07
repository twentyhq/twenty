import {
  type CommandConfirmationModalResult,
  type FrontComponentExecutionContext,
} from 'twenty-sdk/front-component';

export type FrontComponentRuntimeExports = {
  initializeHostCommunicationApi: () => Promise<void>;
  updateContext: (context: FrontComponentExecutionContext) => Promise<void>;
  onConfirmationModalResult: (
    result: CommandConfirmationModalResult,
  ) => Promise<void>;
};
