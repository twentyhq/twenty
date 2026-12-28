import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor } from 'storybook/test';

import { RecordListFetchMoreTrigger } from '@/object-record/record-list/components/RecordListFetchMoreTrigger';
import { recordUpdatesBeingSavedCountState } from '@/object-record/states/recordUpdatesBeingSavedCountState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { ComponentDecorator } from 'twenty-ui/testing';
import { sleep } from '~/utils/sleep';

const setRecordUpdatesBeingSavedCount = (count: number) =>
  jotaiStore.set(recordUpdatesBeingSavedCountState.atom, count);

const meta: Meta<typeof RecordListFetchMoreTrigger> = {
  title: 'Modules/ObjectRecord/RecordList/RecordListFetchMoreTrigger',
  component: RecordListFetchMoreTrigger,
  decorators: [ComponentDecorator],
  args: { fetchMoreRecords: fn() },
  parameters: { chromatic: { disableSnapshot: true } },
  beforeEach: () => {
    setRecordUpdatesBeingSavedCount(1);

    return () => setRecordUpdatesBeingSavedCount(0);
  },
};

export default meta;
type Story = StoryObj<typeof RecordListFetchMoreTrigger>;

export const WaitsForSaveWhenListIsEmpty: Story = {
  args: { isListEmpty: true },
  play: async ({ args }) => {
    await sleep(200);
    await expect(args.fetchMoreRecords).not.toHaveBeenCalled();

    setRecordUpdatesBeingSavedCount(0);

    await waitFor(() => expect(args.fetchMoreRecords).toHaveBeenCalledTimes(1));
  },
};

export const FetchesDuringSaveWhenListHasRows: Story = {
  args: { isListEmpty: false },
  play: async ({ args }) => {
    await waitFor(() => expect(args.fetchMoreRecords).toHaveBeenCalledTimes(1));
  },
};
