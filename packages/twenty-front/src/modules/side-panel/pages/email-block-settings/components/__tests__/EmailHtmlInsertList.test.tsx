import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { EmailHtmlInsertList } from '@/side-panel/pages/email-block-settings/components/EmailHtmlInsertList';

const closeSidePanelMenu = jest.fn();
jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({ closeSidePanelMenu }),
}));

jest.mock('@/activities/emails/hooks/useCampaignEmailEditorVariables', () => ({
  useCampaignEmailEditorVariables: () => ({
    listVariablesWithExistingFallback: () => [
      {
        label: 'First name',
        name: 'firstName',
        rawTemplateVariable: "{{person.firstName ?? 'there'}}",
      },
    ],
  }),
}));

const uploadEmailImage = jest.fn();
jest.mock('@/activities/emails/hooks/useUploadEmailImage', () => ({
  useUploadEmailImage: () => ({ uploadEmailImage }),
}));

const renderList = (insertAtCursor: (text: string) => void) =>
  render(
    <I18nProvider i18n={i18n}>
      <EmailHtmlInsertList insertAtCursor={insertAtCursor} />
    </I18nProvider>,
  );

describe('EmailHtmlInsertList', () => {
  beforeAll(() => {
    i18n.loadAndActivate({ locale: 'en', messages: {} });
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('inserts a variable with its existing fallback and closes the panel', async () => {
    const insertAtCursor = jest.fn();

    renderList(insertAtCursor);
    await userEvent.click(screen.getByRole('button', { name: 'First name' }));

    expect(insertAtCursor).toHaveBeenCalledWith(
      "{{person.firstName ?? 'there'}}",
    );
    expect(closeSidePanelMenu).toHaveBeenCalled();
  });

  it('inserts an uploaded image as an escaped img tag', async () => {
    const insertAtCursor = jest.fn();

    uploadEmailImage.mockResolvedValue({
      fileId: 'file-id',
      url: 'https://files.example.com/a"b.png',
    });
    const { container } = renderList(insertAtCursor);
    const fileInput = container.querySelector('input[type="file"]');

    if (!(fileInput instanceof HTMLInputElement)) {
      throw new Error('Expected the image file input');
    }

    await userEvent.upload(
      fileInput,
      new File(['image'], 'logo.png', { type: 'image/png' }),
    );

    await waitFor(() =>
      expect(insertAtCursor).toHaveBeenCalledWith(
        '<img src="https://files.example.com/a&quot;b.png" alt="" style="max-width: 100%;">',
      ),
    );
  });

  it('inserts nothing when the upload fails', async () => {
    const insertAtCursor = jest.fn();

    uploadEmailImage.mockRejectedValue(new Error('Upload failed'));
    const { container } = renderList(insertAtCursor);
    const fileInput = container.querySelector('input[type="file"]');

    if (!(fileInput instanceof HTMLInputElement)) {
      throw new Error('Expected the image file input');
    }

    await userEvent.upload(
      fileInput,
      new File(['image'], 'logo.png', { type: 'image/png' }),
    );

    await waitFor(() => expect(uploadEmailImage).toHaveBeenCalled());
    expect(insertAtCursor).not.toHaveBeenCalled();
  });
});
