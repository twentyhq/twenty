import { rejectPreviewHostActionOrThrow } from '@/host/thread/utils/rejectPreviewHostActionOrThrow';
import { type WorkerFrontComponentHostCommunicationApi } from '@/types/WorkerFrontComponentHostCommunicationApi';
import { createOpenCommandConfirmationModalAdapter } from '@/remote/thread/utils/createOpenCommandConfirmationModalAdapter';
import { type FrontComponentHostCommunicationApi } from '@/types/FrontComponentHostCommunicationApi';

export const buildFrontComponentHostCommunicationApiFromThreadImports = (
  hostThreadImports: FrontComponentHostCommunicationApi,
): Required<WorkerFrontComponentHostCommunicationApi> => ({
  queryMetadata:
    hostThreadImports.queryMetadata ?? rejectPreviewHostActionOrThrow,
  navigate: hostThreadImports.navigate,
  requestAccessTokenRefresh: hostThreadImports.requestAccessTokenRefresh,
  openSidePanelPage: hostThreadImports.openSidePanelPage,
  openCommandConfirmationModal:
    createOpenCommandConfirmationModalAdapter(hostThreadImports),
  unmountFrontComponent: hostThreadImports.unmountFrontComponent,
  enqueueSnackbar: hostThreadImports.enqueueSnackbar,
  closeSidePanel: hostThreadImports.closeSidePanel,
  updateProgress: hostThreadImports.updateProgress,
  copyToClipboard: hostThreadImports.copyToClipboard,
  answerToolCallApproval: hostThreadImports.answerToolCallApproval,
  changeToolCallRequestIndex: hostThreadImports.changeToolCallRequestIndex,
  reportToolCallRequestPagerDrawn:
    hostThreadImports.reportToolCallRequestPagerDrawn,
  uploadFile: hostThreadImports.uploadFile,
  storageSet: hostThreadImports.storageSet,
  storageDelete: hostThreadImports.storageDelete,
  storageClear: hostThreadImports.storageClear,
});
