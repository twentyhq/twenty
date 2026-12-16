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
