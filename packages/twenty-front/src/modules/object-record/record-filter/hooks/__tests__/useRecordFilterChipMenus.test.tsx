import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RecordFilterOperand } from 'twenty-shared/types';

import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { useRecordFilterChipMenus } from '@/object-record/record-filter/hooks/useRecordFilterChipMenus';

const ChipWithAnchor = ({
  chipKey,
  valueLabel,
}: {
  chipKey?: string;
  valueLabel: string;
}) => {
  const {
    menuAnchorElement,
    setChipElement,
    setSegmentElement,
    valueSegmentRef,
  } = useRecordFilterChipMenus([]);

  return (
    <>
      <RecordFilterChip
        key={chipKey}
        ref={setChipElement}
        valueSegmentRef={valueSegmentRef}
        fieldLabel="Stage"
        operand={RecordFilterOperand.IS}
        valueLabel={valueLabel}
        onSegmentClick={(_, event) => setSegmentElement(event.currentTarget)}
      />
      <output>
        {menuAnchorElement?.getAttribute('role') ??
          menuAnchorElement?.textContent}
      </output>
    </>
  );
};

const renderChip = ({
  valueLabel,
  chipKey,
}: {
  valueLabel: string;
  chipKey?: string;
}) => (
  <I18nProvider i18n={i18n}>
    <ChipWithAnchor chipKey={chipKey} valueLabel={valueLabel} />
  </I18nProvider>
);

describe('useRecordFilterChipMenus', () => {
  it('anchors the menu to the chip once the pressed value is gone', async () => {
    const { rerender } = render(renderChip({ valueLabel: 'New' }));

    await userEvent.click(screen.getByRole('button', { name: 'New' }));
    expect(screen.getByRole('status')).toHaveTextContent('New');

    rerender(renderChip({ valueLabel: '' }));
    expect(screen.getByRole('status')).toHaveTextContent('group');
  });

  it('keeps the menu under the condition when the value goes away', async () => {
    const { rerender } = render(renderChip({ valueLabel: 'New' }));

    await userEvent.click(screen.getByRole('button', { name: 'is' }));
    rerender(renderChip({ valueLabel: '' }));

    expect(screen.getByRole('status')).toHaveTextContent('is');
  });

  it('anchors the menu to the new chip when the chip mounts again', async () => {
    const { rerender } = render(
      renderChip({ valueLabel: 'New', chipKey: 'text-chip' }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Stage' }));
    rerender(renderChip({ valueLabel: 'New', chipKey: 'relation-chip' }));

    expect(screen.getByRole('status')).toHaveTextContent('group');
  });
});
