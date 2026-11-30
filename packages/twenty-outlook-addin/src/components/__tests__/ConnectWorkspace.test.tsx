import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ConnectWorkspace } from '../ConnectWorkspace';

describe('ConnectWorkspace', () => {
  it('submits the workspace URL', async () => {
    const onConnect = vi.fn();

    render(
      <ConnectWorkspace
        isConnecting={false}
        errorMessage={null}
        onConnect={onConnect}
      />,
    );

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Workspace URL' }),
      'acme.twenty.com',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Connect to Twenty' }),
    );

    expect(onConnect).toHaveBeenCalledTimes(1);
    expect(onConnect).toHaveBeenCalledWith('acme.twenty.com');
  });

  it('shows the last error and disables the button while waiting', () => {
    render(
      <ConnectWorkspace
        isConnecting
        errorMessage="Twenty connection was canceled."
        onConnect={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Twenty connection was canceled.',
    );
    expect(
      screen.getByRole('button', { name: 'Waiting for sign-in…' }),
    ).toBeDisabled();
  });
});
