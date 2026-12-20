import { isNonEmptyString } from '@sniptt/guards';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';

export const findWorkspaceBaseUrlOrThrow = async (): Promise<
  string | undefined
> => {
  const { currentWorkspace } = await new MetadataApiClient().query({
    currentWorkspace: {
      workspaceUrls: { customUrl: true, subdomainUrl: true },
    },
  });

  return [
    currentWorkspace?.workspaceUrls?.customUrl,
    currentWorkspace?.workspaceUrls?.subdomainUrl,
  ]
    .find(isNonEmptyString)
    ?.replace(/\/+$/, '');
};
