import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { ComponentDecorator } from '@ui/testing';

import { Dropdown } from '../Dropdown';
import { DROPDOWN_STORY_A11Y_PARAMETERS } from './dropdownStoryA11yParameters';

type NestedSectionsExampleProps = {
  scrollable?: boolean;
};

const NestedSectionsExample = ({ scrollable }: NestedSectionsExampleProps) => (
  <Dropdown.Root type="menu">
    <Dropdown.Trigger>Add item</Dropdown.Trigger>
    <Dropdown.Content aria-label="Add item" width={240}>
      <Dropdown.Section scrollable={scrollable}>
        <Dropdown.Section label="Objects">
          <Dropdown.ActionItem>Companies</Dropdown.ActionItem>
          <Dropdown.ActionItem>People</Dropdown.ActionItem>
        </Dropdown.Section>
        <Dropdown.Section label="Other">
          <Dropdown.ActionItem>Folder</Dropdown.ActionItem>
          <Dropdown.ActionItem>Link</Dropdown.ActionItem>
        </Dropdown.Section>
      </Dropdown.Section>
    </Dropdown.Content>
  </Dropdown.Root>
);

const meta: Meta<typeof NestedSectionsExample> = {
  id: 'ui-components-dropdown-interactions-sections',
  title: 'UI/Components/Navigation/Dropdown/Interactions/Sections',
  tags: ['!autodocs'],
  component: NestedSectionsExample,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 320, height: 280 },
    a11y: DROPDOWN_STORY_A11Y_PARAMETERS,
  },
};

export default meta;
type Story = StoryObj<typeof NestedSectionsExample>;

export const NestedSections: Story = {
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: 'Add item' }),
    );
    const popup = await body.findByRole('menu', { name: 'Add item' });
    const firstItem = within(popup).getByRole('menuitem', {
      name: 'Companies',
    });

    await waitFor(() => {
      const popupRect = popup.getBoundingClientRect();
      const firstItemRect = firstItem.getBoundingClientRect();

      expect(firstItemRect.left - popupRect.left - popup.clientLeft).toBe(4);
      expect(popupRect.right - firstItemRect.right - popup.clientLeft).toBe(4);
    });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(popup).not.toBeInTheDocument());
  },
};

export const NestedSectionsScrollable: Story = {
  ...NestedSections,
  args: { scrollable: true },
};
