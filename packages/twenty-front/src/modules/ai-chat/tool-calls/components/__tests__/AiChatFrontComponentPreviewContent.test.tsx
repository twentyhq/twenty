import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { type MetadataApiClient } from 'twenty-client-sdk/metadata';
import { PageLayoutType } from 'twenty-shared/types';

import { AiChatFrontComponentPreviewContent } from '@/ai-chat/tool-calls/components/AiChatFrontComponentPreviewContent';

let queryMetadata: MetadataApiClient['query'];
jest.mock('twenty-front-component-renderer', () => ({
  FrontComponentSourceRenderer: (props: {
    queryMetadata: MetadataApiClient['query'];
  }) => {
    queryMetadata = props.queryMetadata;
    return <span>Sample opportunity</span>;
  },
}));

const loadToken = jest.fn();
jest.mock(
  '@/front-components/hooks/useFrontComponentApplicationTokenPair',
  () => ({
    useFrontComponentApplicationTokenPair: () => ({
      loadFrontComponentApplicationTokenPair: loadToken,
    }),
  }),
);

const renderPreview = (draftId: string, store = createStore()) =>
  render(
    <I18nProvider i18n={i18n}>
      <Provider store={store}>
        <AiChatFrontComponentPreviewContent
          draftId={draftId}
          preview={{
            pageLayoutType: PageLayoutType.RECORD_PAGE,
            isCurrent: true,
            componentSource: '',
            sharedDependenciesSource: '',
            applicationId: 'draft-app',
            mockQueryResult: {},
          }}
          isRendered
          loadPreview={async () => true}
          reportPreviewRendered={jest.fn()}
          reportPreviewError={jest.fn()}
          error={undefined}
        />
      </Provider>
    </I18nProvider>,
  );

const readMetadata = () => queryMetadata({ __typename: true });
const allowButton = { name: 'Allow metadata access' };
const originalFetch = globalThis.fetch;
const fetchMetadata = jest.fn();

beforeEach(() => {
  loadToken
    .mockReset()
    .mockResolvedValue({ applicationAccessToken: { token: 'app-token' } });
  fetchMetadata.mockReset().mockResolvedValue({
    ok: true,
    status: 200,
    text: async () => JSON.stringify({ data: { __typename: 'Query' } }),
  });
  globalThis.fetch = fetchMetadata;
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

it('waits for one decision before concurrent live reads and asks again for a revised draft', async () => {
  const user = userEvent.setup();
  const store = createStore();
  const first = renderPreview('first', store);
  expect(screen.getByText('Sample opportunity')).toBeVisible();
  expect(screen.queryByRole('button', allowButton)).toBeNull();

  const reads = Promise.all([readMetadata(), readMetadata()]);
  const allow = await screen.findByRole('button', allowButton);
  expect(loadToken).not.toHaveBeenCalled();
  expect(fetchMetadata).not.toHaveBeenCalled();
  await user.click(allow);
  await expect(reads).resolves.toEqual([
    { __typename: 'Query' },
    { __typename: 'Query' },
  ]);
  expect(loadToken).toHaveBeenCalledWith('draft-app');
  first.unmount();

  const reopened = renderPreview('first', store);
  await expect(readMetadata()).resolves.toEqual({ __typename: 'Query' });
  reopened.unmount();

  renderPreview('revision', store);
  const denied = expect(readMetadata()).rejects.toMatchObject({
    code: 'AI_FRONT_COMPONENT_PREVIEW_METADATA_ACCESS_DENIED',
  });
  await user.click(await screen.findByRole('button', { name: 'Deny access' }));
  await denied;
  await expect(readMetadata()).rejects.toMatchObject({
    code: 'AI_FRONT_COMPONENT_PREVIEW_METADATA_ACCESS_DENIED',
  });
  expect(fetchMetadata).toHaveBeenCalledTimes(3);
  expect(loadToken).toHaveBeenCalledTimes(3);
});

it('cancels a pending read when the viewer closes the preview', async () => {
  const preview = renderPreview('closed');
  const result = expect(readMetadata()).rejects.toMatchObject({
    code: 'AI_FRONT_COMPONENT_PREVIEW_METADATA_ACCESS_DENIED',
  });
  await screen.findByRole('button', allowButton);
  preview.unmount();
  await result;
  expect(loadToken).not.toHaveBeenCalled();
  expect(fetchMetadata).not.toHaveBeenCalled();
});
