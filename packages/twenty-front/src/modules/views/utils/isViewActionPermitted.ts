import { type View } from '@/views/types/View';

export const isViewActionPermitted = ({
  view,
  action,
  isPermittedOnWorkspaceViews,
}: {
  view: Pick<View, 'isPrivate' | 'callerPermissions'>;
  action: 'canUpdate' | 'canDelete';
  isPermittedOnWorkspaceViews: boolean;
}): boolean =>
  view.isPrivate
    ? // Only views received live miss their permissions, and those are the member's own
      (view.callerPermissions?.[action] ?? true)
    : isPermittedOnWorkspaceViews;
