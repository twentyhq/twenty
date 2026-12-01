import { useAtom, useStore } from 'jotai';
import { useCallback, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { aiChatPreviewMetadataPermissionFamilyState } from '@/ai-chat/tool-calls/states/aiChatPreviewMetadataPermissionFamilyState';
import { getSessionGeneration } from '@/auth/utils/getSessionGeneration';

export const useAiChatPreviewMetadataPermission = (draftId: string) => {
  const store = useStore();
  const [sessionGeneration] = useState(getSessionGeneration);
  const permissionAtom = aiChatPreviewMetadataPermissionFamilyState.atomFamily({
    draftId,
    sessionGeneration,
  });
  const [permission, setPermission] = useAtom(permissionAtom);
  const [isRequested, setIsRequested] = useState(false);
  const [signal, setSignal] = useState<AbortSignal>();

  const previewRef = useCallback((element: HTMLDivElement | null) => {
    if (!isDefined(element)) {
      return;
    }

    const controller = new AbortController();
    setSignal(controller.signal);
    return () => controller.abort();
  }, []);

  const requestPermission = useCallback(async () => {
    if (
      !isDefined(signal) ||
      signal.aborted ||
      getSessionGeneration() !== sessionGeneration
    ) {
      return false;
    }

    if (!isDefined(store.get(permissionAtom))) {
      setIsRequested(true);
      await new Promise<void>((resolve) => {
        const finish = () => {
          unsubscribe();
          signal.removeEventListener('abort', finish);
          resolve();
        };
        const unsubscribe = store.sub(permissionAtom, finish);
        signal.addEventListener('abort', finish, { once: true });
      });
    }

    return (
      !signal.aborted &&
      getSessionGeneration() === sessionGeneration &&
      store.get(permissionAtom) === 'allowed'
    );
  }, [permissionAtom, sessionGeneration, signal, store]);

  return {
    previewRef,
    requestPermission,
    setPermission,
    isPermissionRequested: isRequested && !isDefined(permission),
  };
};
