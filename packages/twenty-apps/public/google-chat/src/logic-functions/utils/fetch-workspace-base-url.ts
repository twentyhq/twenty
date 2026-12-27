import { isNonEmptyString } from '@sniptt/guards';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { raceAgainstTimeoutOrThrow } from 'src/logic-functions/utils/race-against-timeout-or-throw';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';

const LOOKUP_TIMEOUT_MS = 5000;

const readWorkspaceBaseUrls = async (): Promise<string[]> => {
  const { currentWorkspace } = await new MetadataApiClient().query({
    currentWorkspace: {
      workspaceUrls: { customUrl: true, subdomainUrl: true },
    },
  });

  return [
    currentWorkspace?.workspaceUrls?.customUrl,
    currentWorkspace?.workspaceUrls?.subdomainUrl,
  ]
    .filter(isNonEmptyString)
    .map((url) => url.replace(/\/+$/, ''));
};

// The custom domain first: a workspace that has one still serves its subdomain
export const fetchWorkspaceBaseUrls = async (): Promise<string[]> => {
  try {
    const baseUrls = await raceAgainstTimeoutOrThrow({
      promise: readWorkspaceBaseUrls(),
      timeoutMs: LOOKUP_TIMEOUT_MS,
      timeoutError: new Error(`lookup took over ${LOOKUP_TIMEOUT_MS}ms`),
    });

    if (baseUrls.length === 0) {
      console.warn(
        '[google-chat] workspace URL is missing, record links are disabled',
      );
    }

    return baseUrls;
  } catch (error) {
    console.warn(
      `[google-chat] failed to read the workspace URL, record links are disabled: ${toErrorMessage(error)}`,
    );

    return [];
  }
};

export const fetchWorkspaceBaseUrl = async (): Promise<string | undefined> =>
  (await fetchWorkspaceBaseUrls())[0];
