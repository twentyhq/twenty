import { type FrontComponentRuntimeThread } from '@/types/FrontComponentRuntimeThread';
import { type FrontComponentExecutionContext } from 'twenty-sdk/front-component';
import { useEffect } from 'react';

type FrontComponentUpdateContextEffectProps = {
  thread: FrontComponentRuntimeThread;
  executionContext: FrontComponentExecutionContext;
  onExecutionContextInitialized: () => void;
};

export const FrontComponentUpdateContextEffect = ({
  thread,
  executionContext,
  onExecutionContextInitialized,
}: FrontComponentUpdateContextEffectProps) => {
  useEffect(() => {
    const updateContext = async () => {
      await thread.imports.updateContext(executionContext).catch(() => {});
      onExecutionContextInitialized();
    };

    updateContext();
  }, [executionContext, onExecutionContextInitialized, thread]);

  return null;
};
