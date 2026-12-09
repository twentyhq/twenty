import { type App } from '@modelcontextprotocol/ext-apps';
import { AppPath, SidePanelPages } from 'twenty-shared/types';
import { isNonEmptyString } from '@sniptt/guards';
import { CustomError, getAppPath } from 'twenty-shared/utils';

import { rejectMcpAppHostActionOrThrow } from '@/mcp-app/utils/rejectMcpAppHostActionOrThrow';
import { type WorkerFrontComponentHostCommunicationApi } from '@/types/WorkerFrontComponentHostCommunicationApi';

// queryMetadata only serves preview mock clients; real clients reach the API directly
type FrontComponentMcpAppHostCommunicationApi = Required<
  Omit<WorkerFrontComponentHostCommunicationApi, 'queryMetadata'>
>;

export const buildFrontComponentMcpAppHostCommunicationApi = ({
  app,
  workspaceUrl,
  requestAccessTokenRefresh,
}: {
  app: App;
  workspaceUrl: string;
  requestAccessTokenRefresh: () => Promise<string>;
}): FrontComponentMcpAppHostCommunicationApi => {
  // Twenty pages cannot open inside the host, so they open in Twenty itself
  const openWorkspacePath = async (path: string): Promise<void> => {
    const { isError } = await app.openLink({
      url: new URL(path, workspaceUrl).toString(),
    });

    if (isError) {
      throw new CustomError(
        'The host refused to open the link.',
        'FRONT_COMPONENT_MCP_APP_LINK_REFUSED',
      );
    }
  };

  return {
    navigate: (to, params, queryParams) =>
      openWorkspacePath(getAppPath(to, params, queryParams)),
    openSidePanelPage: (params) => {
      if ('to' in params) {
        const path = getAppPath(
          params.to,
          params.params as never,
          params.queryParams,
        );

        return openWorkspacePath(
          isNonEmptyString(params.hash)
            ? `${path}#${encodeURIComponent(params.hash)}`
            : path,
        );
      }

      if (params.page === SidePanelPages.ViewRecord) {
        return openWorkspacePath(
          getAppPath(AppPath.RecordShowPage, {
            objectNameSingular: params.objectNameSingular,
            objectRecordId: params.recordId,
          }),
        );
      }

      return rejectMcpAppHostActionOrThrow();
    },
    unmountFrontComponent: () => app.requestTeardown(),
    closeSidePanel: async () => {
      if (app.getHostContext()?.displayMode === 'fullscreen') {
        await app.requestDisplayMode({ mode: 'inline' });
      }
    },
    copyToClipboard: (text) => navigator.clipboard.writeText(text),
    requestAccessTokenRefresh,
    openCommandConfirmationModal: rejectMcpAppHostActionOrThrow,
    enqueueSnackbar: rejectMcpAppHostActionOrThrow,
    updateProgress: rejectMcpAppHostActionOrThrow,
    answerToolCallApproval: rejectMcpAppHostActionOrThrow,
    changeToolCallRequestIndex: rejectMcpAppHostActionOrThrow,
    reportToolCallRequestPagerDrawn: rejectMcpAppHostActionOrThrow,
    uploadFile: rejectMcpAppHostActionOrThrow,
    storageSet: rejectMcpAppHostActionOrThrow,
    storageDelete: rejectMcpAppHostActionOrThrow,
    storageClear: rejectMcpAppHostActionOrThrow,
  };
};
