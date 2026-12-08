import { HelmetProvider } from '@dr.pogodin/react-helmet';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { lazy, Suspense, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';

const RecordContent = () => <div>Record content</div>;

const ListWithSuspendingRecord = () => {
  const [isRecordOpen, setIsRecordOpen] = useState(false);
  const [LazyRecordContent] = useState(() =>
    lazy(() => Promise.resolve({ default: RecordContent })),
  );

  return (
    <HelmetProvider>
      <PageTitle title="List" />
      <button onClick={() => setIsRecordOpen(!isRecordOpen)}>
        {isRecordOpen ? 'Close record' : 'Open record'}
      </button>
      {isRecordOpen && (
        <Suspense fallback={null}>
          <PageTitle title="Record" />
          <LazyRecordContent />
        </Suspense>
      )}
    </HelmetProvider>
  );
};

const meta: Meta<typeof PageTitle> = {
  title: 'UI/Utilities/PageTitle/PageTitle',
  component: PageTitle,
};

export default meta;

type Story = StoryObj<typeof PageTitle>;

export const FallsBackAfterSuspendedMountIsRemoved: Story = {
  render: () => <ListWithSuspendingRecord />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() => expect(document.title).toBe('List'));

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Open record' }),
    );
    await canvas.findByText('Record content');
    await waitFor(() => expect(document.title).toBe('Record'));

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Close record' }),
    );
    await waitFor(() => expect(document.title).toBe('List'));
  },
};
