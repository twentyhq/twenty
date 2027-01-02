import { MockedProvider } from '@apollo/client/testing/react';
import { renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useMetadataSharing } from '@/metadata-sharing/hooks/useMetadataSharing';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import {
  BillingEntitlementKey,
  ShareableMetadataName,
} from '~/generated-metadata/graphql';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <MockedProvider>
      <ToastProvider>{children}</ToastProvider>
    </MockedProvider>
  </JotaiProvider>
);

const renderMetadataSharing = (isSharingInPlan: boolean) => {
  jotaiStore.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    billingEntitlements: [
      { key: BillingEntitlementKey.RECORD_SHARING, value: isSharingInPlan },
    ],
  });

  return renderHook(
    () =>
      useMetadataSharing({
        metadata: {
          metadataName: ShareableMetadataName.VIEW,
          metadataId: 'view-id',
        },
        isPrivate: true,
        canManageSharing: false,
      }),
    { wrapper: Wrapper },
  ).result.current;
};

describe('useMetadataSharing', () => {
  beforeEach(() => {
    resetJotaiStore();
  });

  it('lets a workspace whose plan includes sharing add and remove shares', () => {
    const { isUpgradeRequired, setShare, removeShare } =
      renderMetadataSharing(true);

    expect(isUpgradeRequired).toBe(false);
    expect(setShare).toBeDefined();
    expect(removeShare).toBeDefined();
  });

  it('only lets a workspace whose plan does not include sharing remove shares', () => {
    const { isUpgradeRequired, setShare, removeShare } =
      renderMetadataSharing(false);

    expect(isUpgradeRequired).toBe(true);
    expect(setShare).toBeUndefined();
    expect(removeShare).toBeDefined();
  });
});
