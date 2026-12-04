import { type MockedResponse } from '@apollo/client/testing';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, renderHook, screen, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';
import { AgentChatThreadConversationType } from 'twenty-shared/ai';

import { useAiChatFileUpload } from '@/ai-chat/composer/hooks/useAiChatFileUpload';
import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';
import { aiChatComposerUploadingFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerUploadingFilesFamilyState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { AppToaster } from '@/ui/feedback/toast/components/AppToaster';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { CreateFileUploadDocument } from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const createFileUploadMock: MockedResponse = {
  request: { query: CreateFileUploadDocument, variables: () => true },
  result: {
    data: {
      createFileUpload: {
        fileId: '20202020-0000-4000-8000-0000000000f1',
        uploadUrl: 'https://storage.twenty.com/upload',
        contentType: 'application/pdf',
        expiresAt: '2026-10-14T00:15:00.000Z',
      },
    },
  },
};

const putFile = jest.fn(
  (_input: RequestInfo | URL, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', reject);
    }),
);

global.fetch = putFile;

const MetadataAndApolloMocksWrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: [
    createFileUploadMock,
    createFileUploadMock,
    createFileUploadMock,
  ],
});

const DIRECT_MESSAGE_THREAD_ID = '20202020-0000-4000-8000-000000000001';
const NEW_THREAD_ID = '20202020-0000-4000-8000-000000000002';
const FAILED_UPLOAD_THREAD_ID = '20202020-0000-4000-8000-000000000003';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <MetadataAndApolloMocksWrapper>
    <I18nProvider i18n={i18n}>
      {children}
      <AppToaster />
    </I18nProvider>
  </MetadataAndApolloMocksWrapper>
);

describe('useAiChatFileUpload', () => {
  it('uploads in a DM and aborts files removed from the selection', async () => {
    const directMessageAtom = recordStoreFamilyState.atomFamily(
      DIRECT_MESSAGE_THREAD_ID,
    );
    const previousDirectMessage = jotaiStore.get(directMessageAtom);
    jotaiStore.set(directMessageAtom, {
      id: DIRECT_MESSAGE_THREAD_ID,
      __typename: 'AgentChatThread',
      conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
    });
    const { result } = renderHook(() => useAiChatFileUpload(), {
      wrapper: Wrapper,
    });
    const file = new File(['brief'], 'brief.pdf');

    let upload: ReturnType<typeof result.current.uploadFiles> = Promise.resolve(
      [],
    );

    try {
      act(() => {
        upload = result.current.uploadFiles({
          files: [file],
          threadId: DIRECT_MESSAGE_THREAD_ID,
        });
      });

      await waitFor(() => expect(putFile).toHaveBeenCalled());

      await act(async () => {
        jotaiStore.set(
          aiChatComposerUploadingFilesFamilyState.atomFamily({
            threadId: DIRECT_MESSAGE_THREAD_ID,
          }),
          [],
        );
        await upload;
      });

      expect(putFile.mock.calls[0][1]?.signal?.aborted).toBe(true);
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    } finally {
      jotaiStore.set(directMessageAtom, previousDirectMessage);
    }
  });

  it('refuses a file over the size limit with a message and does not upload it', async () => {
    putFile.mockClear();
    const { result } = renderHook(() => useAiChatFileUpload(), {
      wrapper: Wrapper,
    });
    const oversizedFile = new File(['big'], 'big.pdf');
    Object.defineProperty(oversizedFile, 'size', {
      value: 51 * 1024 * 1024,
    });

    let uploadedFiles: Awaited<ReturnType<typeof result.current.uploadFiles>> =
      [];

    await act(async () => {
      uploadedFiles = await result.current.uploadFiles({
        files: [oversizedFile],
        threadId: NEW_THREAD_ID,
      });
    });

    expect(uploadedFiles).toEqual([]);
    expect(putFile).not.toHaveBeenCalled();
    expect(
      await screen.findByText(
        'Couldn\'t attach "big.pdf". Files must be 50.0 MB or smaller.',
      ),
    ).toBeInTheDocument();
    expect(
      jotaiStore.get(
        aiChatComposerUploadingFilesFamilyState.atomFamily({
          threadId: NEW_THREAD_ID,
        }),
      ),
    ).toEqual([]);
  });

  it('keeps a failed upload in the composer and retries it', async () => {
    putFile.mockClear();
    putFile.mockImplementationOnce(() =>
      Promise.reject(new Error('Network error')),
    );
    const { result } = renderHook(() => useAiChatFileUpload(), {
      wrapper: Wrapper,
    });
    const file = new File(['notes'], 'notes.pdf');
    const localFilesAtom = aiChatComposerLocalFilesFamilyState.atomFamily({
      threadId: FAILED_UPLOAD_THREAD_ID,
    });
    const uploadingFilesAtom =
      aiChatComposerUploadingFilesFamilyState.atomFamily({
        threadId: FAILED_UPLOAD_THREAD_ID,
      });

    await act(async () => {
      await result.current.uploadFiles({
        files: [file],
        threadId: FAILED_UPLOAD_THREAD_ID,
      });
    });

    expect(jotaiStore.get(localFilesAtom)).toEqual([
      expect.objectContaining({ file, hasUploadFailed: true }),
    ]);
    expect(jotaiStore.get(uploadingFilesAtom)).toEqual([]);

    act(() => {
      result.current.retryUpload({ file, threadId: FAILED_UPLOAD_THREAD_ID });
    });

    expect(jotaiStore.get(localFilesAtom)).toEqual([
      expect.objectContaining({ file, hasUploadFailed: false }),
    ]);
    expect(jotaiStore.get(uploadingFilesAtom)).toEqual([file]);

    await waitFor(() => expect(putFile).toHaveBeenCalledTimes(2));

    act(() => {
      jotaiStore.set(uploadingFilesAtom, []);
    });
  });
});
