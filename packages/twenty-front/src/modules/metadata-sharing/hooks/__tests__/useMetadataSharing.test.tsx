import { MockedProvider } from '@apollo/client/testing/react';
import { renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useMetadataSharing } from '@/metadata-sharing/hooks/useMetadataSharing';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import {
  BillingEntitlementKey,
  PermissionFlagType,
  ShareableMetadataName,
} from '~/generated-metadata/graphql';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <MockedProvider>
      <ToastProvider>{children}</ToastProvider>
    </MockedProvider>
  </JotaiProvider>
);

const renderMetadataSharing = ({
  isSharingInPlan,
  hasSharePermission = true,
}: {
  isSharingInPlan: boolean;
  hasSharePermission?: boolean;
}) => {
  jotaiStore.set(currentUserWorkspaceState.atom, {
    ...mockedUserData.currentUserWorkspace,
    permissionFlags: hasSharePermission ? [PermissionFlagType.VIEW_SHARE] : [],
  });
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
    const { isUpgradeRequired, setShare, removeShare } = renderMetadataSharing({
      isSharingInPlan: true,
    });

    expect(isUpgradeRequired).toBe(false);
    expect(setShare).toBeDefined();
    expect(removeShare).toBeDefined();
  });

  it('only lets a workspace whose plan does not include sharing remove shares', () => {
    const { isUpgradeRequired, setShare, removeShare } = renderMetadataSharing({
      isSharingInPlan: false,
    });

    expect(isUpgradeRequired).toBe(true);
    expect(setShare).toBeUndefined();
    expect(removeShare).toBeDefined();
  });

  it.each([true, false])(
    'only lets a member whose role cannot share remove shares, without suggesting an upgrade (sharing in plan: %s)',
    (isSharingInPlan) => {
      const { isUpgradeRequired, setShare, removeShare } =
        renderMetadataSharing({ isSharingInPlan, hasSharePermission: false });

      expect(isUpgradeRequired).toBe(false);
      expect(setShare).toBeUndefined();
      expect(removeShare).toBeDefined();
    },
  );
});
