import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreCurrentNativePageKeyComponentState } from '@/context-store/states/contextStoreCurrentNativePageKeyComponentState';
import { useAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentState';
import { useEffect } from 'react';
import { type NativePageKey } from 'twenty-shared/types';

type RouteContextStoreNativePageKeyEffectProps = {
  nativePageKey: NativePageKey | null;
};

export const RouteContextStoreNativePageKeyEffect = ({
  nativePageKey,
}: RouteContextStoreNativePageKeyEffectProps) => {
  const [
    contextStoreCurrentNativePageKey,
    setContextStoreCurrentNativePageKey,
  ] = useAtomComponentState(
    contextStoreCurrentNativePageKeyComponentState,
    useContextStoreInstanceId(),
  );

  useEffect(() => {
    if (contextStoreCurrentNativePageKey !== nativePageKey) {
      setContextStoreCurrentNativePageKey(nativePageKey);
    }
  }, [
    contextStoreCurrentNativePageKey,
    nativePageKey,
    setContextStoreCurrentNativePageKey,
  ]);

  return null;
};
