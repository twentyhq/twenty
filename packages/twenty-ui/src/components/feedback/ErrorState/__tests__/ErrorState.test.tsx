import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { ErrorState } from '@ui/components/feedback/ErrorState/ErrorState';

import styles from '../ErrorState.module.scss';

runComponentConformance({
  name: 'ErrorState.Root',
  element: <ErrorState.Root>Message</ErrorState.Root>,
  ownClassName: styles.root,
  refInstanceOf: HTMLDivElement,
  renderPropTagName: 'section',
});

runComponentConformance({
  name: 'ErrorState.Content',
  element: <ErrorState.Content>Message</ErrorState.Content>,
  ownClassName: styles.content,
  refInstanceOf: HTMLDivElement,
  renderPropTagName: 'section',
});

runComponentConformance({
  name: 'ErrorState.Title',
  element: <ErrorState.Title>Message</ErrorState.Title>,
  ownClassName: styles.title,
  refInstanceOf: HTMLHeadingElement,
  renderPropTagName: 'h3',
});

runComponentConformance({
  name: 'ErrorState.Description',
  element: <ErrorState.Description>Message</ErrorState.Description>,
  ownClassName: styles.description,
  refInstanceOf: HTMLDivElement,
  renderPropTagName: 'section',
});
