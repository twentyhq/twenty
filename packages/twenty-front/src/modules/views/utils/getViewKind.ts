import { isThirdPartyApplication } from '@/applications/utils/isThirdPartyApplication';
import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';
import { type View } from '@/views/types/View';
import { type ViewKind } from '@/views/types/ViewKind';

export const getViewKind = ({
  view,
  currentWorkspace,
}: {
  view: Pick<View, 'isPrivate' | 'applicationId'>;
  currentWorkspace:
    | Pick<
        CurrentWorkspace,
        'installedApplications' | 'workspaceCustomApplication'
      >
    | null
    | undefined;
}): ViewKind => {
  if (view.isPrivate) {
    return 'private';
  }

  const application = currentWorkspace?.installedApplications.find(
    ({ id }) => id === view.applicationId,
  );

  return isThirdPartyApplication({ application, currentWorkspace })
    ? 'app'
    : 'workspace';
};
