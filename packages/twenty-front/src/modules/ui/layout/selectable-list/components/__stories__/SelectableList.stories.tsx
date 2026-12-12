import { SelectableList } from '@/ui/layout/selectable-list/components/SelectableList';
import { type SelectableListPreselection } from '@/ui/layout/selectable-list/types/SelectableListPreselection';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { useSelectableListNativeItemRef } from '@/ui/layout/selectable-list/hooks/useSelectableListNativeItemRef';
import { usePushFocusItemToFocusStack } from '@/ui/utilities/focus/hooks/usePushFocusItemToFocusStack';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { isNonEmptyString } from '@sniptt/guards';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { ComponentDecorator } from 'twenty-ui/testing';

const ITEM_LABELS = [
  'Content Marketing',
  'Growth Hacking',
  'Search Engine',
  'Viral Marketing',
];

const focusId = 'selectable-list-story';

type RenderProps = {
  onEnter: (itemLabel: string) => void;
  preselection?: SelectableListPreselection;
  passiveItemLabels?: string[];
};

type NativeSelectableItemProps = {
  itemLabel: string;
  onEnter: () => void;
};

const NativeSelectableItem = ({
  itemLabel,
  onEnter,
}: NativeSelectableItemProps) => {
  const nativeItemRef = useSelectableListNativeItemRef(itemLabel);

  return (
    <SelectableListItem itemId={itemLabel} onEnter={onEnter}>
      <ListItemButton ref={nativeItemRef} onClick={onEnter}>
        {itemLabel}
      </ListItemButton>
    </SelectableListItem>
  );
};

const SelectableListStoryFocusEffect = () => {
  const { pushFocusItemToFocusStack } = usePushFocusItemToFocusStack();

  useEffect(() => {
    pushFocusItemToFocusStack({
      focusId,
      component: {
        type: FocusComponentType.DROPDOWN,
        instanceId: focusId,
      },
    });
  }, [pushFocusItemToFocusStack]);

  return null;
};

const Render = ({
  onEnter,
  preselection,
  passiveItemLabels = [],
}: RenderProps) => {
  const [searchFilter, setSearchFilter] = useState('');

  const filteredItemLabels = ITEM_LABELS.filter((itemLabel) =>
    itemLabel.toLowerCase().includes(searchFilter.toLowerCase()),
  );

  return (
    <SelectableList
      selectableListInstanceId={focusId}
      selectableItemIdArray={filteredItemLabels}
      focusId={focusId}
      preselection={
        preselection ?? (isNonEmptyString(searchFilter) ? 'first-item' : 'none')
      }
    >
      <SelectableListStoryFocusEffect />
      <input
        aria-label="Search"
        value={searchFilter}
        onChange={(event) => setSearchFilter(event.currentTarget.value)}
        autoFocus
      />
      {filteredItemLabels.map((itemLabel) =>
        passiveItemLabels.includes(itemLabel) ? (
          <SelectableListItem
            key={itemLabel}
            itemId={itemLabel}
            onEnter={() => onEnter(itemLabel)}
          >
            <div>{itemLabel}</div>
          </SelectableListItem>
        ) : (
          <NativeSelectableItem
            key={itemLabel}
            itemLabel={itemLabel}
            onEnter={() => onEnter(itemLabel)}
          />
        ),
      )}
    </SelectableList>
  );
};

const meta: Meta<typeof Render> = {
  title: 'UI/Layout/SelectableList/SelectableList',
  component: Render,
  decorators: [ComponentDecorator],
  args: {
    onEnter: fn(),
  },
  render: Render,
};

export default meta;
type Story = StoryObj<typeof Render>;

export const PreselectsFirstMatchingItem: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.type(await canvas.findByLabelText('Search'), 'marketing');

    await waitFor(() => {
      expect(canvas.queryByText('Growth Hacking')).not.toBeInTheDocument();
    });

    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(args.onEnter).toHaveBeenCalledWith('Content Marketing');
    });
  },
};

export const KeepsSelectedItemWhileItStillMatches: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    const searchInput = await canvas.findByLabelText('Search');

    await userEvent.type(searchInput, 'ar');

    await waitFor(() => {
      expect(canvas.getByText('Search Engine')).toBeVisible();
    });

    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.type(searchInput, 'k');

    await waitFor(() => {
      expect(canvas.queryByText('Search Engine')).not.toBeInTheDocument();
    });

    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(args.onEnter).toHaveBeenCalledWith('Viral Marketing');
    });
  },
};

export const SelectsNothingWithoutMatchingItem: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.type(await canvas.findByLabelText('Search'), 'xyz123');

    await waitFor(() => {
      expect(canvas.queryByText('Content Marketing')).not.toBeInTheDocument();
    });

    await userEvent.keyboard('{Enter}');

    expect(args.onEnter).not.toHaveBeenCalled();
  },
};

export const SelectsNothingWithoutPreselection: Story = {
  args: {
    preselection: 'none',
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.type(await canvas.findByLabelText('Search'), 'marketing');

    await waitFor(() => {
      expect(canvas.queryByText('Growth Hacking')).not.toBeInTheDocument();
    });

    await userEvent.keyboard('{Enter}');

    expect(args.onEnter).not.toHaveBeenCalled();
  },
};

export const NavigatesNativeOwnersAfterPointerSelection: Story = {
  args: {
    preselection: 'first-item',
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Content Marketing' }),
    );
    await userEvent.keyboard('{ArrowDown}{Enter}');

    await waitFor(() => {
      expect(args.onEnter).toHaveBeenLastCalledWith('Growth Hacking');
      expect(
        canvas.getByRole('button', { name: 'Growth Hacking' }),
      ).toHaveFocus();
    });
  },
};

export const NavigatesFromNativeToApplicationOwnedItems: Story = {
  args: {
    preselection: 'first-item',
    passiveItemLabels: ['Growth Hacking'],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const nativeAction = await canvas.findByRole('button', {
      name: 'Content Marketing',
    });

    await userEvent.click(nativeAction);
    await userEvent.keyboard('{ArrowDown}');

    expect(nativeAction).not.toHaveFocus();

    await userEvent.keyboard('{Enter}');

    expect(args.onEnter).toHaveBeenCalledTimes(2);
    expect(args.onEnter).toHaveBeenLastCalledWith('Growth Hacking');
  },
};
