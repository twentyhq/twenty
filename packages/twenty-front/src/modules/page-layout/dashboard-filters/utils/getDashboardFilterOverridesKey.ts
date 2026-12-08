export const getDashboardFilterOverridesKey = ({
  workspaceMemberId,
  pageLayoutId,
}: {
  workspaceMemberId: string;
  pageLayoutId: string;
}) => `${workspaceMemberId}:${pageLayoutId}`;
