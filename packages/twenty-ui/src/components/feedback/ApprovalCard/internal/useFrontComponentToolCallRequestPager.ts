import { useMemo, useSyncExternalStore } from 'react';

import { type ApprovalCardPager } from '../types/ApprovalCardPager';

type FrontComponentToolCallRequestPager = Omit<
  ApprovalCardPager,
  'onIndexChange' | 'disabled'
>;

type FrontComponentSandboxGlobals = {
  __twentySdkExecutionContext__?: {
    toolCallRequestPager?: FrontComponentToolCallRequestPager;
  };
  __twentySdkContextListeners__?: Set<() => void>;
  frontComponentHostCommunicationApi?: {
    changeToolCallRequestIndex?: (index: number) => unknown;
  };
};

const getFrontComponentSandboxGlobals = () =>
  globalThis as FrontComponentSandboxGlobals;

const subscribeToExecutionContext = (listener: () => void) => {
  const listeners =
    getFrontComponentSandboxGlobals().__twentySdkContextListeners__;

  listeners?.add(listener);

  return () => {
    listeners?.delete(listener);
  };
};

const getToolCallRequestPager = () =>
  getFrontComponentSandboxGlobals().__twentySdkExecutionContext__
    ?.toolCallRequestPager ?? null;

const changeToolCallRequestIndex = (index: number) => {
  void getFrontComponentSandboxGlobals().frontComponentHostCommunicationApi?.changeToolCallRequestIndex?.(
    index,
  );
};

export const useFrontComponentToolCallRequestPager =
  (): ApprovalCardPager | null => {
    const toolCallRequestPager = useSyncExternalStore(
      subscribeToExecutionContext,
      getToolCallRequestPager,
      () => null,
    );

    return useMemo(
      () =>
        toolCallRequestPager === null
          ? null
          : {
              index: toolCallRequestPager.index,
              count: toolCallRequestPager.count,
              positionText: toolCallRequestPager.positionText,
              previousLabel: toolCallRequestPager.previousLabel,
              nextLabel: toolCallRequestPager.nextLabel,
              onIndexChange: changeToolCallRequestIndex,
            },
      [toolCallRequestPager],
    );
  };
