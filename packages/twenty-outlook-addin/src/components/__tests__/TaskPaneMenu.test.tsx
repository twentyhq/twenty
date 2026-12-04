import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TaskPaneMenu } from '../TaskPaneMenu';

const workspace = { name: 'Acme', frontendUrl: 'https://acme.twenty.com' };

describe('TaskPaneMenu', () => {
  it('signs out from the workspace menu', async () => {
    const onSignOut = vi.fn();

    render(<TaskPaneMenu workspace={workspace} onSignOut={onSignOut} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Workspace options' }),
    );

    expect(await screen.findByText('Acme')).toBeVisible();

    await userEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('opens the workspace in Twenty', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);

    render(<TaskPaneMenu workspace={workspace} onSignOut={vi.fn()} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Workspace options' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Open in Twenty' }),
    );

    expect(open).toHaveBeenCalledWith(
      'https://acme.twenty.com',
      '_blank',
      'noopener,noreferrer',
    );
    open.mockRestore();
  });
});
