import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ComponentProps, type ReactNode } from 'react';
import { RecordFilterOperand } from 'twenty-shared/types';
import { IconFilter } from 'twenty-ui/icon';

import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider i18n={i18n}>{children}</I18nProvider>
);

const renderChip = ({
  operand,
  operandLabel = 'contains',
  valueLabel = 'acme',
  onClick,
  onRemove = jest.fn(),
}: Partial<ComponentProps<typeof RecordFilterChip>> = {}) =>
  render(
    <RecordFilterChip
      fieldLabel="Name"
      operand={operand}
      operandLabel={operandLabel}
      valueLabel={valueLabel}
      Icon={IconFilter}
      isEditorOpen={false}
      onClick={onClick}
      onRemove={onRemove}
    />,
    { wrapper: Wrapper },
  );

describe('RecordFilterChip', () => {
  it('reports a press on any segment', async () => {
    const onClick = jest.fn();

    renderChip({ onClick });

    for (const name of ['Name', 'contains', 'acme']) {
      await userEvent.click(screen.getByRole('button', { name }));
    }

    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('names a condition shown as a symbol', () => {
    renderChip({
      operand: RecordFilterOperand.GREATER_THAN_OR_EQUAL,
      operandLabel: '≥',
      valueLabel: '100',
    });

    expect(
      screen.getByRole('button', { name: 'Greater than or equal' }),
    ).toHaveTextContent('≥');
  });

  it('removes the filter without opening its editor', async () => {
    const onClick = jest.fn();
    const onRemove = jest.fn();

    renderChip({ onClick, onRemove });

    await userEvent.click(
      screen.getByRole('button', { name: 'Remove Name filter' }),
    );

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
  });
});
