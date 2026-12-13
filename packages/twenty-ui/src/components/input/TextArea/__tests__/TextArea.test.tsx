import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';

import { TextArea } from '../TextArea';

runComponentConformance({
  name: 'TextArea',
  element: <TextArea label="Notes" />,
  refInstanceOf: HTMLTextAreaElement,
  renderPropTagName: 'textarea',
});

it('submits multiline text and skips disabled fields', async () => {
  const user = userEvent.setup();

  render(
    <form aria-label="Service">
      <TextArea label="Description" name="description" />
      <TextArea label="Notes" name="notes" defaultValue="Private" disabled />
    </form>,
  );

  const description = screen.getByRole('textbox', { name: 'Description' });
  await user.type(description, 'Import contacts{Enter}Review duplicates');

  const form = screen.getByRole<HTMLFormElement>('form', { name: 'Service' });
  expect(Object.fromEntries(new FormData(form))).toEqual({
    description: 'Import contacts\nReview duplicates',
  });
});
