import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';
import { buildHtmlModeEmailDocument } from 'twenty-shared/utils';

import { CampaignEmailBodyContext } from '@/activities/emails/contexts/CampaignEmailBodyContext';
import { useCampaignEmailEditorVariables } from '@/activities/emails/hooks/useCampaignEmailEditorVariables';

jest.mock('@/object-metadata/hooks/useObjectMetadataItem', () => ({
  useObjectMetadataItem: () => ({ objectMetadataItem: { fields: [] } }),
}));

const renderWithCampaignBody = (body: string) =>
  renderHook(() => useCampaignEmailEditorVariables(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <I18nProvider i18n={i18n}>
        <Provider store={createStore()}>
          <CampaignEmailBodyContext.Provider
            value={{ campaignId: 'campaign-id', body }}
          >
            {children}
          </CampaignEmailBodyContext.Provider>
        </Provider>
      </I18nProvider>
    ),
  });

describe('useCampaignEmailEditorVariables', () => {
  it('reuses a fallback already written in an HTML mode body', () => {
    const { result } = renderWithCampaignBody(
      JSON.stringify(
        buildHtmlModeEmailDocument(
          '<p>Hi {{personId | default: "friend"}}</p>',
        ),
      ),
    );

    expect(
      result.current.formatTemplateVariableWithExistingFallback('personId'),
    ).toBe('{{personId | default: "friend"}}');
  });
});
