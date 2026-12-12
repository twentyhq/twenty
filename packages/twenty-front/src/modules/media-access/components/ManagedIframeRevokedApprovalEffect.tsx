import { useEffect } from 'react';

type ManagedIframeRevokedApprovalEffectProps = {
  onRevoked: () => void;
};

// Not cleared during render: other iframe sessions subscribe to the approval.
export const ManagedIframeRevokedApprovalEffect = ({
  onRevoked,
}: ManagedIframeRevokedApprovalEffectProps) => {
  useEffect(() => {
    onRevoked();
  }, [onRevoked]);

  return null;
};
