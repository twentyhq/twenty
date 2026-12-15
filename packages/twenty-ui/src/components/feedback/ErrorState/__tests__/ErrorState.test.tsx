import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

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

describe('ErrorState', () => {
  it('supports a page heading and a navigation link outside the message', () => {
    render(
      <ErrorState.Root>
        <ErrorState.Content>
          <ErrorState.Title level={1}>Page not found</ErrorState.Title>
          <ErrorState.Description>This page has moved.</ErrorState.Description>
        </ErrorState.Content>
        <a href="/">Back to content</a>
      </ErrorState.Root>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeVisible();
    expect(screen.getByText('This page has moved.')).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Back to content' }),
    ).toHaveAttribute('href', '/');
  });
});
