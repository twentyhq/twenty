import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

import styles from '../ApprovalCard.module.scss';

export const getVisibleApprovalCardContent = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(
    doNotTranslate(`.${styles.content}:not([hidden] *)`),
  );
