import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CORE_PICTURE_MAX_FILE_SIZE_IN_MB } from 'twenty-shared/constants';
import { ToastProvider, Toaster } from 'twenty-ui/components/feedback';

import { SettingsImageInput } from '@/settings/components/SettingsImageInput';

const MAX_FILE_SIZE_IN_BYTES = CORE_PICTURE_MAX_FILE_SIZE_IN_MB * 1024 * 1024;
const ACCEPTED_FILES_DESCRIPTION = `Pick a square PNG, JPEG, GIF or WebP up to ${CORE_PICTURE_MAX_FILE_SIZE_IN_MB} MB.`;

const createFile = ({
  name,
  type,
  size = 1,
}: {
  name: string;
  type: string;
  size?: number;
}) => new File([new Uint8Array(size)], name, { type });

const renderSettingsImageInput = () => {
  const onFileSelect = jest.fn();

  const { container } = render(
    <I18nProvider i18n={i18n}>
      <ToastProvider>
        <SettingsImageInput picture={null} onFileSelect={onFileSelect} />
        <Toaster />
      </ToastProvider>
    </I18nProvider>,
  );

  const fileInput = container.querySelector('input[type="file"]');

  if (!(fileInput instanceof HTMLInputElement)) {
    throw new Error('The picture file input is missing');
  }

  return { fileInput, onFileSelect };
};

describe('SettingsImageInput', () => {
  it('rejects a file that is not a PNG, JPEG, GIF or WebP', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { fileInput, onFileSelect } = renderSettingsImageInput();

    await user.upload(
      fileInput,
      createFile({ name: 'logo.svg', type: 'image/svg+xml' }),
    );

    expect(
      await screen.findByText("This file isn't a PNG, JPEG, GIF or WebP"),
    ).toBeInTheDocument();
    expect(screen.getByText(ACCEPTED_FILES_DESCRIPTION)).toBeInTheDocument();
    expect(onFileSelect).not.toHaveBeenCalled();
  });

  it('rejects a file over the size limit', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { fileInput, onFileSelect } = renderSettingsImageInput();

    await user.upload(
      fileInput,
      createFile({
        name: 'logo.png',
        type: 'image/png',
        size: MAX_FILE_SIZE_IN_BYTES + 1,
      }),
    );

    expect(
      await screen.findByText('This file is too large (10.0 MB)'),
    ).toBeInTheDocument();
    expect(screen.getByText(ACCEPTED_FILES_DESCRIPTION)).toBeInTheDocument();
    expect(onFileSelect).not.toHaveBeenCalled();
  });

  it('selects an accepted file at the size limit', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { fileInput, onFileSelect } = renderSettingsImageInput();
    const file = createFile({
      name: 'logo.png',
      type: 'image/png',
      size: MAX_FILE_SIZE_IN_BYTES,
    });

    await user.upload(fileInput, file);

    expect(onFileSelect).toHaveBeenCalledTimes(1);
    expect(onFileSelect).toHaveBeenCalledWith(file);
  });

  it('lets a file without a reported type through to the upload', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { fileInput, onFileSelect } = renderSettingsImageInput();
    const file = createFile({ name: 'logo', type: '' });

    await user.upload(fileInput, file);

    expect(onFileSelect).toHaveBeenCalledTimes(1);
    expect(onFileSelect).toHaveBeenCalledWith(file);
  });
});
