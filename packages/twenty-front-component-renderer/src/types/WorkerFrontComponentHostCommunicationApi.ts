import { type MetadataApiClient } from 'twenty-client-sdk/metadata';
import {
  type AnswerToolCallApprovalFunction,
  type ChangeToolCallRequestIndexFunction,
  type CloseSidePanelFunction,
  type CopyToClipboardFunction,
  type EnqueueSnackbarFunction,
  type NavigateFunction,
  type OpenCommandConfirmationModalFunction,
  type OpenSidePanelPageFunction,
  type ReportToolCallRequestPagerDrawnFunction,
  type RequestAccessTokenRefreshFunction,
  type StorageClearFunction,
  type StorageDeleteFunction,
  type StorageSetFunction,
  type UnmountFrontComponentFunction,
  type UpdateProgressFunction,
  type UploadFileFunction,
} from 'twenty-sdk/front-component';

export type WorkerFrontComponentHostCommunicationApi = {
  queryMetadata?: MetadataApiClient['query'];
  navigate?: NavigateFunction;
  requestAccessTokenRefresh?: RequestAccessTokenRefreshFunction;
  openSidePanelPage?: OpenSidePanelPageFunction;
  openCommandConfirmationModal?: OpenCommandConfirmationModalFunction;
  unmountFrontComponent?: UnmountFrontComponentFunction;
  enqueueSnackbar?: EnqueueSnackbarFunction;
  closeSidePanel?: CloseSidePanelFunction;
  updateProgress?: UpdateProgressFunction;
  copyToClipboard?: CopyToClipboardFunction;
  answerToolCallApproval?: AnswerToolCallApprovalFunction;
  changeToolCallRequestIndex?: ChangeToolCallRequestIndexFunction;
  reportToolCallRequestPagerDrawn?: ReportToolCallRequestPagerDrawnFunction;
  uploadFile?: UploadFileFunction;
  storageSet?: StorageSetFunction;
  storageDelete?: StorageDeleteFunction;
  storageClear?: StorageClearFunction;
};
