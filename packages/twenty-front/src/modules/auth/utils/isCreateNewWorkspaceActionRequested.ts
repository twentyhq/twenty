import { CREATE_NEW_WORKSPACE_ACTION } from '@/auth/sign-in-up/constants/CreateNewWorkspaceAction';
import { SIGN_IN_UP_ACTION_SEARCH_PARAM } from '@/auth/sign-in-up/constants/SignInUpActionSearchParam';

export const isCreateNewWorkspaceActionRequested = () =>
  new URLSearchParams(window.location.search).get(
    SIGN_IN_UP_ACTION_SEARCH_PARAM,
  ) === CREATE_NEW_WORKSPACE_ACTION;
