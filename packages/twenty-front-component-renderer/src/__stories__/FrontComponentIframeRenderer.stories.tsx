import { type Meta, type StoryObj } from '@storybook/react-vite';
import { type ComponentProps } from 'react';
import { expect, fn, waitFor } from 'storybook/test';

import { FrontComponentIframeRenderer } from '@/host/components/FrontComponentIframeRenderer';
import { FRONT_COMPONENT_HOST_COMMUNICATION_API_NOOP } from '@/host/thread/constants/FrontComponentHostCommunicationApiNoop';
import { getBuiltStoryComponentPathForRender } from '@/__stories__/utils/getBuiltStoryComponentPathForRender';

const errorHandler = fn();
const readyHandler = fn();

const meta: Meta<typeof FrontComponentIframeRenderer> = {
  title: 'FrontComponent/Iframe',
  component: FrontComponentIframeRenderer,
  parameters: {
    layout: 'padded',
  },
  args: {
    onError: errorHandler,
    onReady: readyHandler,
    colorScheme: 'light',
    applicationAccessToken: 'fake-token',
    frontComponentHostCommunicationApi:
      FRONT_COMPONENT_HOST_COMMUNICATION_API_NOOP,
    executionContext: {
      frontComponentId: 'storybook-iframe-test',
      userId: 'test-user-abc-123',
      recordId: null,
      selectedRecordIds: [],
      timelineActivityId: null,
      colorScheme: 'light',
    },
  },
  beforeEach: () => {
    errorHandler.mockClear();
    readyHandler.mockClear();
  },
};

export default meta;
type Story = StoryObj<typeof FrontComponentIframeRenderer>;

const findFrontComponentIframeOrThrow = async (
  canvasElement: HTMLElement,
): Promise<HTMLIFrameElement> =>
  waitFor(
    () => {
      const iframe = canvasElement.querySelector('iframe');

      if (!(iframe instanceof HTMLIFrameElement)) {
        throw new Error('The front component iframe is not mounted yet');
      }

      return iframe;
    },
    { timeout: 10000 },
  );

// The frame has an opaque origin, so these checks stay outside it: Playwright covers its content
export const Static: Story = {
  args: {
    componentUrl: getBuiltStoryComponentPathForRender('static.front-component'),
  },
  play: async ({ canvasElement }) => {
    const iframe = await findFrontComponentIframeOrThrow(canvasElement);

    expect(iframe.getAttribute('sandbox')).not.toContain('allow-same-origin');
    expect(iframe.contentDocument).toBeNull();

    await waitFor(() => expect(readyHandler).toHaveBeenCalled(), {
      timeout: 30000,
    });
    await waitFor(
      () => expect(iframe.getBoundingClientRect().height).toBeGreaterThan(0),
      { timeout: 10000 },
    );
    expect(errorHandler).not.toHaveBeenCalled();
  },
};

export const ErrorHandling: Story = {
  args: {
    componentUrl: getBuiltStoryComponentPathForRender('nonexistent'),
  },
  play: async () => {
    await waitFor(() => expect(errorHandler).toHaveBeenCalled(), {
      timeout: 10000,
    });
    expect(readyHandler).not.toHaveBeenCalled();
  },
};

type PlaygroundStoryArgs = ComponentProps<
  typeof FrontComponentIframeRenderer
> & { componentName: string };

// Pass ?args=componentName:twenty-ui-dropdown to compare any built example with the worker renderer
export const Playground: StoryObj<PlaygroundStoryArgs> = {
  args: {
    componentName: 'interactive',
  },
  render: ({
    componentName,
    executionContext,
    frontComponentHostCommunicationApi,
    onError,
    onReady,
    colorScheme,
    applicationAccessToken,
  }) => (
    <FrontComponentIframeRenderer
      executionContext={{ ...executionContext, colorScheme }}
      frontComponentHostCommunicationApi={frontComponentHostCommunicationApi}
      onError={onError}
      onReady={onReady}
      colorScheme={colorScheme}
      applicationAccessToken={applicationAccessToken}
      componentUrl={getBuiltStoryComponentPathForRender(
        `${componentName}.front-component`,
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    await findFrontComponentIframeOrThrow(canvasElement);

    await waitFor(() => expect(readyHandler).toHaveBeenCalled(), {
      timeout: 30000,
    });

    expect(errorHandler).not.toHaveBeenCalled();
  },
};
