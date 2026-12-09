import { type Meta } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { type FrontComponentExecutionContext } from 'twenty-sdk/front-component';

import { type FrontComponentRenderer } from '@/host/components/FrontComponentRenderer';

export const errorHandler = fn();

export const hostApiMocks = {
  navigate: fn().mockResolvedValue(undefined),
  enqueueSnackbar: fn().mockResolvedValue(undefined),
  openSidePanelPage: fn().mockResolvedValue(undefined),
  closeSidePanel: fn().mockResolvedValue(undefined),
  unmountFrontComponent: fn().mockResolvedValue(undefined),
  updateProgress: fn().mockResolvedValue(undefined),
  requestAccessTokenRefresh: fn().mockResolvedValue('refreshed-token'),
  openCommandConfirmationModal: fn().mockResolvedValue(undefined),
  copyToClipboard: fn().mockResolvedValue(undefined),
  answerToolCallApproval: fn().mockResolvedValue(undefined),
  changeToolCallRequestIndex: fn().mockResolvedValue(undefined),
  reportToolCallRequestPagerDrawn: fn().mockResolvedValue(undefined),
  uploadFile: fn().mockResolvedValue({
    status: 'failed',
    reason: 'upload-failed',
  }),
  storageSet: fn().mockResolvedValue(undefined),
  storageDelete: fn().mockResolvedValue(undefined),
  storageClear: fn().mockResolvedValue(undefined),
};

export const FRONT_COMPONENT_STORY_DEFAULT_EXECUTION_CONTEXT: FrontComponentExecutionContext =
  {
    frontComponentId: 'unset',
    userId: null,
    recordId: null,
    selectedRecordIds: [],
    timelineActivityId: null,
    colorScheme: 'light',
  };

export const FRONT_COMPONENT_STORY_DEFAULT_ARGS: NonNullable<
  Meta<typeof FrontComponentRenderer>['args']
> = {
  onError: errorHandler,
  applicationAccessToken: 'fake-token',
  executionContext: FRONT_COMPONENT_STORY_DEFAULT_EXECUTION_CONTEXT,
  colorScheme: 'light',
  frontComponentHostCommunicationApi: hostApiMocks,
};

export const resetFrontComponentStoryMocks = () => {
  errorHandler.mockClear();
  hostApiMocks.navigate.mockClear();
  hostApiMocks.enqueueSnackbar.mockClear();
  hostApiMocks.openSidePanelPage.mockClear();
  hostApiMocks.closeSidePanel.mockClear();
  hostApiMocks.unmountFrontComponent.mockClear();
  hostApiMocks.updateProgress.mockClear();
  hostApiMocks.requestAccessTokenRefresh.mockClear();
  hostApiMocks.openCommandConfirmationModal.mockClear();
  hostApiMocks.copyToClipboard.mockClear();
  hostApiMocks.answerToolCallApproval.mockClear();
  hostApiMocks.changeToolCallRequestIndex.mockClear();
  hostApiMocks.reportToolCallRequestPagerDrawn.mockClear();
  hostApiMocks.uploadFile.mockClear();
  hostApiMocks.storageSet.mockClear();
  hostApiMocks.storageDelete.mockClear();
  hostApiMocks.storageClear.mockClear();
};
