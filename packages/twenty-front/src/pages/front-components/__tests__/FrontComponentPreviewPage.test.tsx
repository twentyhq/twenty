import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { type ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { FrontComponentPreviewPage } from '~/pages/front-components/FrontComponentPreviewPage';

jest.mock(
  '@/ai-chat/tool-calls/components/AiChatFrontComponentPreview',
  () => ({
    AiChatFrontComponentPreview: ({ draftId }: { draftId: string }) => (
      <div role="region" aria-label={draftId} />
    ),
  }),
);
jest.mock('@/ui/layout/page/components/PageCardHeader', () => ({
  PageCardHeader: () => null,
}));
jest.mock('@/ui/layout/page/components/PageCardLayout', () => ({
  PageCardLayout: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

const renderPreview = (draftId: string) =>
  render(
    <I18nProvider i18n={i18n}>
      <MemoryRouter initialEntries={[`/component-preview/${draftId}`]}>
        <Routes>
          <Route
            path="/component-preview/:draftId"
            element={<FrontComponentPreviewPage />}
          />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );

describe('FrontComponentPreviewPage', () => {
  it('shows the linked revision without asking for approval', () => {
    const draftId = '20202020-0000-4000-8000-000000000001';

    renderPreview(draftId);
    expect(screen.getByRole('region', { name: draftId })).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('rejects invalid links before loading the preview', () => {
    renderPreview('invalid');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Invalid preview link.',
    );
    expect(screen.queryByRole('region')).toBeNull();
  });
});
