import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, http, HttpResponse } from 'msw';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { AiChatFrontComponentPreview } from '@/ai-chat/tool-calls/components/AiChatFrontComponentPreview';
import {
  frontComponentPreviewHandlers,
  getFrontComponentPreviewMock,
} from '@/ai-chat/tool-calls/components/__mocks__/aiChatFrontComponentPreviewMocks';
import { REST_API_BASE_URL } from '@/apollo/constants/RestApiBaseUrl';
import { REACT_APP_SERVER_BASE_URL } from '~/config';

const metadataSource = `import { MetadataApiClient } from 'twenty-client-sdk/metadata';
export default async function render(container) {
  const client = new MetadataApiClient();
  const read = () => client.query({object: {__args: { id: 'opportunity' }, labelSingular: true}});
  const result = document.createElement('html-p');
  container.appendChild(result);
  try {
    const objects = await Promise.all([read(), read()]);
    result.textContent = objects.map(({ object }) => object.labelSingular).join(', ');
  } catch (error) {
    result.textContent = error.message;
  }
}`;

const tokenRequest = fn(() => {
  const token = {
    token: 'preview-story-token',
    expiresAt: '2099-01-01T00:00:00Z',
  };
  return {
    data: {
      generateFrontComponentApplicationTokenPair: {
        applicationAccessToken: token,
        applicationRefreshToken: token,
      },
    },
  };
});
const metadataRequest = fn(() =>
  HttpResponse.json({ data: { object: { labelSingular: 'Deal' } } }),
);

const PreviewRevisions = () => {
  const [draftId, setDraftId] = useState('original');
  return (
    <>
      <button onClick={() => setDraftId('original')}>Original draft</button>
      <button onClick={() => setDraftId('revised')}>Revised draft</button>
      <AiChatFrontComponentPreview draftId={draftId} />
    </>
  );
};

const meta = {
  title: 'Modules/AI/AiChatFrontComponentPreview/Metadata access',
  component: PreviewRevisions,
  beforeEach: () => {
    tokenRequest.mockClear();
    metadataRequest.mockClear();
  },
  parameters: {
    msw: {
      handlers: [
        http.get(
          `${REST_API_BASE_URL}/ai-front-components/drafts/:draftId`,
          ({ params }) =>
            HttpResponse.json({
              ...getFrontComponentPreviewMock(String(params.draftId)),
              componentSource: metadataSource,
            }),
        ),
        http.post(`${REACT_APP_SERVER_BASE_URL}/metadata`, ({ request }) => {
          if (
            request.headers.get('Authorization') ===
            'Bearer preview-story-token'
          ) {
            return metadataRequest();
          }
        }),
        graphql.mutation('GenerateFrontComponentApplicationTokenPair', () =>
          HttpResponse.json(tokenRequest()),
        ),
        ...frontComponentPreviewHandlers,
      ],
    },
  },
} satisfies Meta<typeof PreviewRevisions>;

export default meta;

export const ConsentPerRevision: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const findAllow = () =>
      canvas.findByRole(
        'button',
        { name: 'Allow metadata access' },
        { timeout: 30000 },
      );
    const original = canvas.getByRole('button', { name: 'Original draft' });
    const revised = canvas.getByRole('button', { name: 'Revised draft' });

    await findAllow();
    await userEvent.click(revised);
    await findAllow();
    await userEvent.click(original);
    const allow = await findAllow();
    await expect(tokenRequest).not.toHaveBeenCalled();
    await expect(metadataRequest).not.toHaveBeenCalled();
    await userEvent.click(allow);
    await expect(await canvas.findByText('Deal, Deal')).toBeVisible();
    await expect(metadataRequest).toHaveBeenCalledTimes(2);

    await userEvent.click(revised);
    await userEvent.click(
      await canvas.findByRole(
        'button',
        { name: 'Deny access' },
        { timeout: 30000 },
      ),
    );
    await expect(
      await canvas.findByText(
        'Live metadata access was not granted for this preview.',
      ),
    ).toBeVisible();
    await expect(metadataRequest).toHaveBeenCalledTimes(2);

    await userEvent.click(original);
    await expect(
      await canvas.findByText('Deal, Deal', {}, { timeout: 30000 }),
    ).toBeVisible();
    await expect(metadataRequest).toHaveBeenCalledTimes(4);
    await expect(tokenRequest).toHaveBeenCalledTimes(1);
  },
};
