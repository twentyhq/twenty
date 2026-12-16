import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { ChatComposerAttachments } from '@/chat/components/ChatComposerAttachments';
import { ChatAttachmentTile } from '@/chat/components/ChatAttachmentTile';
import { StyledChatComposerBox } from '@/chat/components/StyledChatComposerBox';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';

const createSampleImageFile = ({
  fileName,
  width,
  height,
  color,
}: {
  fileName: string;
  width: number;
  height: number;
  color: string;
}) =>
  new File(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/><circle cx="${width / 2}" cy="${height / 2}" r="${Math.min(width, height) / 3}" fill="white" fill-opacity="0.6"/></svg>`,
    ],
    fileName,
    { type: 'image/svg+xml' },
  );

const LOCAL_FILES: {
  file: File;
  isUploading: boolean;
  hasUploadFailed?: boolean;
}[] = [
  {
    file: createSampleImageFile({
      fileName: 'Portrait.svg',
      width: 300,
      height: 600,
      color: '#7f9c86',
    }),
    isUploading: false,
  },
  {
    file: createSampleImageFile({
      fileName: 'Landscape.svg',
      width: 800,
      height: 400,
      color: '#c98a6b',
    }),
    isUploading: true,
  },
  {
    file: new File(
      ['Name,Species,Age\nRex,Dog,4\nTom,Cat,2\nNemo,Fish,1\n'],
      'Pets.csv',
      { type: 'text/csv' },
    ),
    isUploading: false,
  },
  {
    file: new File(['PK'], 'Archive.zip', { type: 'application/zip' }),
    isUploading: true,
  },
  {
    file: new File(['%PDF'], 'Contract.pdf', { type: 'application/pdf' }),
    isUploading: false,
    hasUploadFailed: true,
  },
];

const ChatComposerPreviewsDemo = () => {
  const [localFiles, setLocalFiles] = useState(LOCAL_FILES);

  return (
    <StyledChatComposerBox>
      <ChatComposerAttachments hasAttachments={localFiles.length > 0}>
        {localFiles.map((localFile) => (
          <ChatAttachmentTile
            key={localFile.file.name}
            fileName={localFile.file.name}
            file={localFile.file}
            isUploading={localFile.isUploading}
            hasUploadFailed={localFile.hasUploadFailed}
            onRetry={() => {}}
            onRemove={() =>
              setLocalFiles((currentLocalFiles) =>
                currentLocalFiles.filter(
                  (currentLocalFile) => currentLocalFile !== localFile,
                ),
              )
            }
          />
        ))}
      </ChatComposerAttachments>
      <span>Write a message</span>
    </StyledChatComposerBox>
  );
};

const meta: Meta<typeof ChatComposerAttachments> = {
  title: 'Modules/Chat/ChatComposerAttachments',
  component: ChatComposerAttachments,
  decorators: [ComponentDecorator, ObjectMetadataItemsDecorator],
};

export default meta;
type Story = StoryObj<typeof ChatComposerAttachments>;

export const WithPreviews: Story = {
  render: () => <ChatComposerPreviewsDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('status', {
        name: 'Uploading Landscape.svg',
      }),
    ).toBeVisible();
    await expect(await canvas.findByText(/Rex,Dog,4/)).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Retry uploading Contract.pdf' }),
    ).toBeVisible();

    await userEvent.click(
      canvas.getByRole('button', { name: 'Remove Landscape.svg' }),
      { pointerEventsCheck: 0 },
    );

    await waitFor(() =>
      expect(
        canvas.queryByRole('button', { name: 'Landscape.svg' }),
      ).not.toBeInTheDocument(),
    );
    await expect(
      canvas.getByRole('button', { name: 'Portrait.svg' }),
    ).toBeInTheDocument();
  },
};

export const Empty: Story = {
  render: () => (
    <StyledChatComposerBox>
      <ChatComposerAttachments hasAttachments={false}>
        {null}
      </ChatComposerAttachments>
      <span>Write a message</span>
    </StyledChatComposerBox>
  ),
};
