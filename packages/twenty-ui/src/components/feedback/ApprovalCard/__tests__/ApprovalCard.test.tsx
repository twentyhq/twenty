import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { Button } from '@ui/primitives/input/Button/Button';

import { ApprovalCard } from '../ApprovalCard';
import styles from '../ApprovalCard.module.scss';

runComponentConformance({
  name: 'ApprovalCard',
  element: (
    <ApprovalCard title="Decline booking" actions={<Button>Decline</Button>}>
      Intro call
    </ApprovalCard>
  ),
  refInstanceOf: HTMLDivElement,
  ownClassName: styles.root,
});

it('finds the visible question when the previous draft stays mounted', () => {
  const { container } = render(
    <div style={ApprovalCard.getScrollStyle('200px')}>
      <div hidden>
        <ApprovalCard>First question</ApprovalCard>
      </div>
      <ApprovalCard>Second question</ApprovalCard>
    </div>,
  );

  expect(ApprovalCard.getVisibleContent(container)?.textContent).toBe(
    'Second question',
  );
});
