import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export type LastAuthenticatedWorkspaceDomain = {
  workspaceUrl: string;
  workspaceId: string;
  hasMultipleWorkspaces?: boolean;
  cookieAttributes?: Cookies.CookieAttributes;
};

export const lastAuthenticatedWorkspaceDomainState = createAtomState<
  | LastAuthenticatedWorkspaceDomain
  | null
  // this type is necessary to let the deletion of cookie. Without the domain the cookie is not deleted.
  | { cookieAttributes?: Cookies.CookieAttributes }
>({
  key: 'lastAuthenticateWorkspaceDomain',
  defaultValue: null,
  useCookieStorage: {
    cookieKey: 'lastAuthenticateWorkspaceDomain',
    attributes: {
      expires: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365),
    },
  },
});
