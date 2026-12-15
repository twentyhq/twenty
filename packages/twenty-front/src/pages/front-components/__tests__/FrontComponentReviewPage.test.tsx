import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { FrontComponentReviewPage } from '~/pages/front-components/FrontComponentReviewPage';

const draftId = '20202020-0000-4000-8000-000000000001';
const mockPreview = jest.fn();
const refreshFrontComponents = jest.fn();

jest.mock('@/ai-chat/tool-calls/hooks/useAiChatFrontComponentPreview', () => ({
  useAiChatFrontComponentPreview: () => mockPreview(),
}));
jest.mock(
  '@/ai-chat/tool-calls/components/AiChatFrontComponentPreviewContent',
  () => ({
    AiChatFrontComponentPreviewContent: () => <div>Sample data</div>,
  }),
);
jest.mock('@/ai-chat/tool-calls/hooks/useRefreshFrontComponents', () => ({
  useRefreshFrontComponents: () => ({ refreshFrontComponents }),
}));
jest.mock('@/apollo/constants/RestApiBaseUrl', () => ({
  REST_API_BASE_URL: '/rest',
}));
jest.mock('@/ui/layout/page/components/PageCardHeader', () => ({
  PageCardHeader: () => null,
}));
jest.mock('@/ui/layout/page/components/PageCardLayout', () => ({
  PageCardLayout: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

const renderReview = () =>
  render(
    <I18nProvider i18n={i18n}>
      <MemoryRouter initialEntries={['/review/' + draftId]}>
        <Routes>
          <Route
            path="/review/:draftId"
            element={<FrontComponentReviewPage />}
          />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );

const preview = {
  isCurrent: true,
  mcpReviewChecksum: 'reviewed',
  name: 'Summary',
};

describe('FrontComponentReviewPage', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true });
  });
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('only submits the displayed revision on approval', async () => {
    const user = userEvent.setup();
    mockPreview.mockReturnValue({ preview, isRendered: true });
    renderReview();
    expect(global.fetch).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Approve and save' }));
    expect(global.fetch).toHaveBeenCalledWith(
      `/rest/ai-front-components/drafts/${draftId}/publish`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ checksum: 'reviewed' }),
      }),
    );
    expect(
      await screen.findByText('Saved to Workspace app'),
    ).toBeInTheDocument();
    expect(refreshFrontComponents).toHaveBeenCalled();
  });

  it.each([
    { preview, isRendered: false },
    { preview, isRendered: true, error: 'render failed' },
  ])('disables approval without a successful render %#', (state) => {
    mockPreview.mockReturnValue(state);
    renderReview();
    expect(
      screen.getByRole('button', { name: 'Approve and save' }),
    ).toBeDisabled();
  });

  it.each([
    { ...preview, isCurrent: false },
    { ...preview, publishedComponentId: draftId },
    { ...preview, mcpReviewChecksum: undefined },
  ])('does not offer approval for stale, saved, or chat drafts %#', (draft) => {
    mockPreview.mockReturnValue({ preview: draft, isRendered: true });
    renderReview();
    expect(
      screen.queryByRole('button', { name: 'Approve and save' }),
    ).toBeNull();
  });
});
