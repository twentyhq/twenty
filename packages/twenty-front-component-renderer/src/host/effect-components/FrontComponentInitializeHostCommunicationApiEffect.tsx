import { type FrontComponentRuntimeThread } from '@/types/FrontComponentRuntimeThread';
import { useEffect } from 'react';

type FrontComponentInitializeHostCommunicationApiEffectProps = {
  thread: FrontComponentRuntimeThread;
};

export const FrontComponentInitializeHostCommunicationApiEffect = ({
  thread,
}: FrontComponentInitializeHostCommunicationApiEffectProps) => {
  useEffect(() => {
    thread.imports.initializeHostCommunicationApi().catch((error) => {
      console.error('Failed to initialize host communication API:', error);
    });
  }, [thread]);

  return null;
};
