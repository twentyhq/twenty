import { type FrontComponentHostCommunicationApi } from '@/types/FrontComponentHostCommunicationApi';
import { buildFrontComponentHostCommunicationApiFromThreadImports } from '../buildFrontComponentHostCommunicationApiFromThreadImports';
import { handleCommandConfirmationModalResult } from '../handleCommandConfirmationModalResult';

const createHostThreadImportsStub = (): FrontComponentHostCommunicationApi => ({
  navigate: jest.fn(),
  requestAccessTokenRefresh: jest.fn(),
  openSidePanelPage: jest.fn(),
  openCommandConfirmationModal: jest.fn(async () => {}),
  unmountFrontComponent: jest.fn(),
  enqueueSnackbar: jest.fn(),
  closeSidePanel: jest.fn(),
  updateProgress: jest.fn(),
  copyToClipboard: jest.fn(),
  answerToolCallApproval: jest.fn(),
  changeToolCallRequestIndex: jest.fn(),
  reportToolCallRequestPagerDrawn: jest.fn(),
  uploadFile: jest.fn(),
  storageSet: jest.fn(),
  storageDelete: jest.fn(),
  storageClear: jest.fn(),
});

describe('buildFrontComponentHostCommunicationApiFromThreadImports', () => {
  afterEach(async () => {
    await handleCommandConfirmationModalResult('cancel');
  });

  it('should map every host api member onto the communication api', () => {
    const hostThreadImports = createHostThreadImportsStub();

    const hostCommunicationApi =
      buildFrontComponentHostCommunicationApiFromThreadImports(
        hostThreadImports,
      );

    expect(Object.keys(hostCommunicationApi).sort()).toEqual([
      'answerToolCallApproval',
      'changeToolCallRequestIndex',
      'closeSidePanel',
      'copyToClipboard',
      'enqueueSnackbar',
      'navigate',
      'openCommandConfirmationModal',
      'openSidePanelPage',
      'queryMetadata',
      'reportToolCallRequestPagerDrawn',
      'requestAccessTokenRefresh',
      'storageClear',
      'storageDelete',
      'storageSet',
      'unmountFrontComponent',
      'updateProgress',
      'uploadFile',
    ]);
    expect(hostCommunicationApi.navigate).toBe(hostThreadImports.navigate);
    expect(hostCommunicationApi.requestAccessTokenRefresh).toBe(
      hostThreadImports.requestAccessTokenRefresh,
    );
    expect(hostCommunicationApi.openSidePanelPage).toBe(
      hostThreadImports.openSidePanelPage,
    );
    expect(hostCommunicationApi.unmountFrontComponent).toBe(
      hostThreadImports.unmountFrontComponent,
    );
    expect(hostCommunicationApi.uploadFile).toBe(hostThreadImports.uploadFile);
    expect(hostCommunicationApi.enqueueSnackbar).toBe(
      hostThreadImports.enqueueSnackbar,
    );
    expect(hostCommunicationApi.closeSidePanel).toBe(
      hostThreadImports.closeSidePanel,
    );
    expect(hostCommunicationApi.updateProgress).toBe(
      hostThreadImports.updateProgress,
    );
    expect(hostCommunicationApi.copyToClipboard).toBe(
      hostThreadImports.copyToClipboard,
    );
    expect(hostCommunicationApi.answerToolCallApproval).toBe(
      hostThreadImports.answerToolCallApproval,
    );
    expect(hostCommunicationApi.changeToolCallRequestIndex).toBe(
      hostThreadImports.changeToolCallRequestIndex,
    );
    expect(hostCommunicationApi.reportToolCallRequestPagerDrawn).toBe(
      hostThreadImports.reportToolCallRequestPagerDrawn,
    );
    expect(hostCommunicationApi.storageSet).toBe(hostThreadImports.storageSet);
    expect(hostCommunicationApi.storageDelete).toBe(
      hostThreadImports.storageDelete,
    );
    expect(hostCommunicationApi.storageClear).toBe(
      hostThreadImports.storageClear,
    );
  });

  it('should wrap openCommandConfirmationModal with the confirmation modal adapter', async () => {
    const hostThreadImports = createHostThreadImportsStub();

    const hostCommunicationApi =
      buildFrontComponentHostCommunicationApiFromThreadImports(
        hostThreadImports,
      );

    expect(hostCommunicationApi.openCommandConfirmationModal).not.toBe(
      hostThreadImports.openCommandConfirmationModal,
    );

    const confirmationResultPromise =
      hostCommunicationApi.openCommandConfirmationModal(
        {} as Parameters<
          typeof hostCommunicationApi.openCommandConfirmationModal
        >[0],
      );

    expect(hostThreadImports.openCommandConfirmationModal).toHaveBeenCalled();

    await handleCommandConfirmationModalResult('confirm');
    await expect(confirmationResultPromise).resolves.toBe('confirm');
  });
});
