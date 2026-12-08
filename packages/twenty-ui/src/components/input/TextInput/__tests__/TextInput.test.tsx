import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { ThemeProvider } from '@ui/theme';

import { TextInput } from '../TextInput';

// TextInput moved from twenty-front as is: className targets the field root,
// ref and aria attributes target the input, and other props are not forwarded.
runComponentConformance({
  name: 'TextInput',
  element: <TextInput aria-label="Name" dataTestId="conformance-root" />,
  refInstanceOf: HTMLInputElement,
  skip: ['dataAttributes', 'className', 'style', 'renderProp'],
});

const renderTextInput = (element: React.ReactElement) =>
  render(<ThemeProvider colorScheme="light">{element}</ThemeProvider>);

describe('TextInput', () => {
  it('labels the input and marks required fields', () => {
    renderTextInput(<TextInput label="Name" required />);

    expect(screen.getByRole('textbox', { name: 'Name*' })).toBeRequired();
  });

  it('describes the input with its hint', () => {
    renderTextInput(<TextInput label="Name" hint="As shown on your ID" />);

    expect(
      screen.getByRole('textbox', { name: 'Name' }),
    ).toHaveAccessibleDescription('As shown on your ID');
  });

  it('shows the error unless the helper is turned off', () => {
    const { rerender } = renderTextInput(
      <TextInput label="Name" error="Name is taken" />,
    );

    expect(screen.getByText('Name is taken')).toBeInTheDocument();

    rerender(
      <ThemeProvider colorScheme="light">
        <TextInput label="Name" error="Name is taken" noErrorHelper />
      </ThemeProvider>,
    );

    expect(screen.queryByText('Name is taken')).not.toBeInTheDocument();
  });

  it('calls onChange with the typed text', async () => {
    const onChange = vi.fn();

    renderTextInput(<TextInput label="Name" onChange={onChange} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'T');

    expect(onChange).toHaveBeenLastCalledWith('T');
  });

  it('calls onChange with an empty string for whitespace-only text', async () => {
    const onChange = vi.fn();

    renderTextInput(<TextInput label="Name" onChange={onChange} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), ' ');

    expect(onChange).toHaveBeenLastCalledWith('');
  });

  it('reveals and hides a password', async () => {
    renderTextInput(<TextInput label="Password" type="password" />);

    const input = screen.getByLabelText('Password');

    expect(input).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByTestId('reveal-password-button'));

    expect(input).toHaveAttribute('type', 'text');

    await userEvent.click(screen.getByTestId('reveal-password-button'));

    expect(input).toHaveAttribute('type', 'password');
  });

  it('runs the right icon action', async () => {
    const onRightIconClick = vi.fn();
    const RightIcon = () => <svg data-testid="right-icon" />;

    renderTextInput(
      <TextInput
        label="Name"
        RightIcon={RightIcon}
        onRightIconClick={onRightIconClick}
      />,
    );
    await userEvent.click(screen.getByTestId('right-icon'));

    expect(onRightIconClick).toHaveBeenCalledTimes(1);
  });

  it('adds password manager opt-outs on request', () => {
    renderTextInput(<TextInput label="Name" ignorePasswordManagers />);

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute(
      'data-1p-ignore',
      'true',
    );
  });
});
