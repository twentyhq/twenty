import { useEffect } from 'react';

type ManagedIframeRevokedApprovalEffectProps = {
  onRevoke: () => void;
};

export const ManagedIframeRevokedApprovalEffect = ({
  onRevoke,
}: ManagedIframeRevokedApprovalEffectProps) => {
  useEffect(() => {
    onRevoke();
  }, [onRevoke]);

  return null;
};
