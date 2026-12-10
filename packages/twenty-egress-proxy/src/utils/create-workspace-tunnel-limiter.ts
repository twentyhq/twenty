export type WorkspaceTunnelLimiter = {
  reserve: (workspaceId: string) => (() => void) | null;
};

// Counts per replica, so the effective limit is this times the number of replicas.
export const createWorkspaceTunnelLimiter = (
  maxTunnelsPerWorkspace: number,
): WorkspaceTunnelLimiter => {
  const openTunnelCountByWorkspace = new Map<string, number>();

  return {
    reserve: (workspaceId) => {
      const openTunnelCount = openTunnelCountByWorkspace.get(workspaceId) ?? 0;

      if (openTunnelCount >= maxTunnelsPerWorkspace) {
        return null;
      }

      openTunnelCountByWorkspace.set(workspaceId, openTunnelCount + 1);

      let isReleased = false;

      return () => {
        if (isReleased) {
          return;
        }

        isReleased = true;

        const remainingTunnelCount =
          (openTunnelCountByWorkspace.get(workspaceId) ?? 1) - 1;

        if (remainingTunnelCount === 0) {
          openTunnelCountByWorkspace.delete(workspaceId);
        } else {
          openTunnelCountByWorkspace.set(workspaceId, remainingTunnelCount);
        }
      };
    },
  };
};
