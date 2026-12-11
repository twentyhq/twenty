import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';

import { useCampaignEmailEditorVariables } from '@/activities/emails/hooks/useCampaignEmailEditorVariables';
import { activeEmailEditorState } from '@/activities/emails/states/activeEmailEditorState';

jest.mock('@/object-metadata/hooks/useObjectMetadataItem', () => ({
  useObjectMetadataItem: () => ({ objectMetadataItem: { fields: [] } }),
}));

const renderWithActiveHtmlEditor = (html: string) => {
  const store = createStore();

  store.set(activeEmailEditorState.atom, {
    mode: 'html',
    html,
    insertAtCursor: jest.fn(),
  });

  return renderHook(() => useCampaignEmailEditorVariables(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <I18nProvider i18n={i18n}>
        <Provider store={store}>{children}</Provider>
      </I18nProvider>
    ),
  });
};

describe('useCampaignEmailEditorVariables', () => {
  it('reuses a fallback already written in the HTML being edited', () => {
    const { result } = renderWithActiveHtmlEditor(
      '<p>Hi {{personId | default: "friend"}}</p>',
    );

    expect(
      result.current.formatTemplateVariableWithExistingFallback('personId'),
    ).toBe('{{personId | default: "friend"}}');
  });
});
