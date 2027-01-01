import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { RecordFilterOperand } from 'twenty-shared/types';

import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider i18n={i18n}>{children}</I18nProvider>
);

describe('RecordFilterChip', () => {
  it('reports which segment was pressed', async () => {
    const onSegmentClick = jest.fn();

    render(
      <RecordFilterChip
        fieldLabel="Name"
        operand={RecordFilterOperand.CONTAINS}
        valueLabel="acme"
        onSegmentClick={onSegmentClick}
      />,
      { wrapper: Wrapper },
    );

    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    await userEvent.click(screen.getByRole('button', { name: 'contains' }));
    await userEvent.click(screen.getByRole('button', { name: 'acme' }));

    expect(onSegmentClick.mock.calls.map(([segment]) => segment)).toEqual([
      'field',
      'operand',
      'value',
    ]);
  });

  it.each([
    { segment: 'field', name: 'Archived', isFieldEditable: false },
    { segment: 'condition', name: 'is', isOperandEditable: false },
  ])(
    'does not report a press on a $segment that cannot change',
    async ({ name, isFieldEditable, isOperandEditable }) => {
      const onSegmentClick = jest.fn();

      render(
        <RecordFilterChip
          fieldLabel="Archived"
          operand={RecordFilterOperand.IS}
          valueLabel="True"
          isFieldEditable={isFieldEditable}
          isOperandEditable={isOperandEditable}
          onSegmentClick={onSegmentClick}
        />,
        { wrapper: Wrapper },
      );

      await userEvent.click(screen.getByRole('button', { name }));

      expect(screen.getByRole('button', { name })).toBeDisabled();
      expect(onSegmentClick).not.toHaveBeenCalled();
    },
  );

  it('keeps the inline value focused when a segment is pressed', async () => {
    const onBlur = jest.fn();

    render(
      <RecordFilterChip
        fieldLabel="Name"
        operand={RecordFilterOperand.CONTAINS}
        valueLabel=""
        valueInput={<input aria-label="Name value" onBlur={onBlur} />}
        onSegmentClick={jest.fn()}
      />,
      { wrapper: Wrapper },
    );

    const input = screen.getByRole('textbox', { name: 'Name value' });

    await userEvent.click(input);
    await userEvent.click(screen.getByRole('button', { name: 'contains' }));

    expect(input).toHaveFocus();
    expect(onBlur).not.toHaveBeenCalled();
  });

  it('names a condition shown as a symbol', () => {
    render(
      <RecordFilterChip
        fieldLabel="Amount"
        operand={RecordFilterOperand.GREATER_THAN_OR_EQUAL}
        valueLabel="100"
      />,
      { wrapper: Wrapper },
    );

    expect(
      screen.getByRole('button', { name: 'Greater than or equal' }),
    ).toHaveTextContent('≥');
  });

  it('removes without letting the click reach what surrounds the chip', async () => {
    const onRemove = jest.fn();
    const onClick = jest.fn();

    render(
      <div onClick={onClick}>
        <RecordFilterChip
          fieldLabel="Name"
          operand={RecordFilterOperand.CONTAINS}
          valueLabel="acme"
          onRemove={onRemove}
        />
      </div>,
      { wrapper: Wrapper },
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Remove Name filter' }),
    );

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
  });
});
