import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { expect, waitFor, within } from 'storybook/test';
import { ThemeProvider } from 'twenty-ui/theme';

import { AppRouteErrorFallback } from '@/error-handler/components/AppRouteErrorFallback';

const ThrowingRoute = (): never => {
  throw new Error('Target object metadata item not found');
};

const RouterWithThrowingRoute = () => {
  const [router] = useState(() =>
    createMemoryRouter([
      {
        path: '/',
        element: <ThrowingRoute />,
        errorElement: <AppRouteErrorFallback />,
      },
    ]),
  );

  return <RouterProvider router={router} />;
};

const meta: Meta<typeof RouterWithThrowingRoute> = {
  title: 'Modules/ErrorHandler/AppRouteErrorFallback',
  component: RouterWithThrowingRoute,
  parameters: { layout: 'fullscreen' },
};

export default meta;

type Story = StoryObj<typeof RouterWithThrowingRoute>;

export const RouteRenderError: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() =>
      expect(canvas.getByText('Sorry, something went wrong')).toBeVisible(),
    );
    await expect(canvas.getByRole('button', { name: 'Reload' })).toBeVisible();
    await expect(
      canvas.queryByText('Unexpected Application Error!'),
    ).not.toBeInTheDocument();
  },
};

export const RouteRenderErrorDark: Story = {
  decorators: [
    (Story) => (
      <ThemeProvider colorScheme="dark" applyToRoot={false}>
        <Story />
      </ThemeProvider>
    ),
  ],
  play: RouteRenderError.play,
};
