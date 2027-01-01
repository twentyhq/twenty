import { type Meta, type StoryObj } from '@storybook/react-vite';
import { JsonTree } from '@ui/components/data-display/JsonTree/JsonTree';
import { isTwoFirstDepths } from '@ui/components/data-display/JsonTree/internal/utils/isTwoFirstDepths';
import { Button } from '@ui/primitives/input/Button/Button';
import { type FormEvent } from 'react';
import { A11Y_DEFER_COLOR_CONTRAST } from '@ui/testing';
import {
  expect,
  fn,
  userEvent,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from 'storybook/test';

const meta: Meta<typeof JsonTree> = {
  id: 'ui-jsonvisualizer-jsontree',
  title: 'UI/Components/Data display/JsonTree',
  component: JsonTree,
  args: {
    shouldExpandNodeInitially: () => true,
    emptyArrayLabel: 'Empty Array',
    emptyObjectLabel: 'Empty Object',
    emptyStringLabel: '[empty string]',
    arrowButtonCollapsedLabel: 'Expand',
    arrowButtonExpandedLabel: 'Collapse',
  },
  argTypes: {},
};

export default meta;

type Story = StoryObj<typeof JsonTree>;

export const Display: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: { name: 'Acme', active: true, contacts: [] },
    emptyStringLabel: 'Empty text',
    emptyArrayLabel: 'No items',
    emptyObjectLabel: 'No properties',
    arrowButtonCollapsedLabel: 'Expand node',
    arrowButtonExpandedLabel: 'Collapse node',
    shouldExpandNodeInitially: isTwoFirstDepths,
  },
};

export const String: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: 'Hello',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const node = await canvas.findByText('Hello');

    expect(node).toBeVisible();
    expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  },
};

export const StringWithSpecialCharacters: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: 'Merry \n Christmas \t 🎄',
    onNodeValueClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    const node = await canvas.findByText('Merry Christmas 🎄');

    await userEvent.click(node);

    await waitFor(() => {
      expect(args.onNodeValueClick).toHaveBeenCalledWith(
        'Merry \n Christmas \t 🎄',
      );
    });
  },
};

export const Number: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: 42,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const node = await canvas.findByText('42');

    expect(node).toBeVisible();
  },
};

export const Boolean: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const node = await canvas.findByText('true');

    expect(node).toBeVisible();
  },
};

export const Null: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: null,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const node = await canvas.findByText('null');

    expect(node).toBeVisible();
  },
};

export const ArraySimple: Story = {
  args: {
    value: [1, 2, 3],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const node = await canvas.findByText('3');

    expect(node).toBeVisible();
  },
};

export const ArrayEmpty: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: [],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const emptyState = await canvas.findByText('Empty Array');

    expect(emptyState).toBeVisible();
  },
};

export const ArrayNested: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: [1, 2, ['a', 'b', 'c'], 3],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const nestedArrayElements = await canvas.findByText('[3]');

    expect(nestedArrayElements).toBeVisible();
  },
};

export const ArrayNestedEmpty: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: [1, 2, [], 3],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const nestedArrayElements = await canvas.findByText('[0]');

    expect(nestedArrayElements).toBeVisible();

    const emptyState = await canvas.findByText('Empty Array');

    expect(emptyState).toBeVisible();
  },
};

export const ArrayWithObjects: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: [
      {
        name: 'John Doe',
        age: 30,
      },
      {
        name: 'John Dowl',
        age: 42,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const nestedObjectItemsCounts = await canvas.findAllByText('{2}');

    expect(nestedObjectItemsCounts).toHaveLength(2);
  },
};

export const ObjectSimple: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      name: 'John Doe',
      age: 30,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const name = await canvas.findByText('John Doe');
    expect(name).toBeVisible();

    const age = await canvas.findByText('30');
    expect(age).toBeVisible();
  },
};

export const ObjectEmpty: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {},
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const emptyState = await canvas.findByText('Empty Object');

    expect(emptyState).toBeVisible();
  },
};

export const ObjectNested: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      person: {
        name: 'John Doe',
        address: {
          street: '123 Main St',
          city: 'New York',
        },
      },
      isActive: true,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const nestedObjectItemsCounts = await canvas.findAllByText('{2}');

    expect(nestedObjectItemsCounts).toHaveLength(2);
  },
};

export const ObjectNestedEmpty: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      person: {},
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const nestedObjectItemsCount = await canvas.findByText('{0}');

    expect(nestedObjectItemsCount).toBeVisible();

    const emptyState = await canvas.findByText('Empty Object');

    expect(emptyState).toBeVisible();
  },
};

export const ObjectWithArray: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      users: [
        { id: 1, name: 'John' },
        { id: 2, name: 'Jane' },
      ],
      settings: {
        theme: 'dark',
        notifications: true,
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const nestedArrayCount = await canvas.findByText('[2]');
    expect(nestedArrayCount).toBeVisible();

    const nestedObjectCounts = await canvas.findAllByText('{2}');
    expect(nestedObjectCounts).toHaveLength(3);
  },
};

export const NestedElementCanBeCollapsed: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      person: {
        name: 'John Doe',
        age: 12,
      },
      isActive: true,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const toggleButton = await canvas.findByRole('button', {
      name: 'Collapse',
    });

    const ageElement = canvas.getByText('age');

    await Promise.all([
      waitForElementToBeRemoved(ageElement),

      userEvent.click(toggleButton),
    ]);

    expect(toggleButton).toHaveTextContent('Expand');
  },
};

export const ExpandingElementExpandsAllItsDescendants: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      person: {
        name: 'John Doe',
        address: {
          street: '123 Main St',
          city: 'New York',
          country: {
            name: 'USA',
            code: 'US',
          },
        },
      },
      isActive: true,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    {
      const allCollapseButtons = await canvas.findAllByRole('button', {
        name: 'Collapse',
      });

      expect(allCollapseButtons).toHaveLength(3);

      for (const collapseButton of allCollapseButtons.reverse()) {
        await userEvent.click(collapseButton);
      }
    }

    const rootExpandButton = await canvas.findByRole('button', {
      name: 'Expand',
    });

    await userEvent.click(rootExpandButton);

    {
      const allCollapseButtons = await canvas.findAllByRole('button', {
        name: 'Collapse',
      });

      expect(allCollapseButtons).toHaveLength(3);
    }
  },
};

export const ExpandTwoFirstDepths: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      person: {
        name: 'John Doe',
        address: {
          street: '123 Main St',
          city: 'New York',
          country: {
            name: 'USA',
            code: 'US',
          },
        },
      },
      isActive: true,
    },
    shouldExpandNodeInitially: isTwoFirstDepths,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const nameElement = await canvas.findByText('name');
    expect(nameElement).toBeVisible();

    const addressElement = await canvas.findByText('address');
    expect(addressElement).toBeVisible();

    const streetElement = canvas.queryByText('street');
    expect(streetElement).not.toBeInTheDocument();

    const countryCodeElement = canvas.queryByText('code');
    expect(countryCodeElement).not.toBeInTheDocument();
  },
};

export const ReallyDeepNestedObject: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      a: {
        b: {
          c: {
            d: {
              e: {
                f: {
                  g: {
                    h: {
                      i: {
                        j: {
                          k: {
                            l: {
                              m: {
                                n: {
                                  o: {
                                    p: {
                                      q: {
                                        r: {
                                          s: {
                                            t: {
                                              u: {
                                                v: {
                                                  w: {
                                                    x: {
                                                      y: {
                                                        z: {
                                                          end: true,
                                                        },
                                                      },
                                                    },
                                                  },
                                                },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        bis: {
          c: {
            d: {
              e: {
                f: {
                  g: {
                    h: {
                      i: {
                        j: {
                          k: {
                            l: {
                              m: {
                                n: {
                                  o: {
                                    p: {
                                      q: {
                                        r: {
                                          s: {
                                            t: {
                                              u: {
                                                v: {
                                                  w: {
                                                    x: {
                                                      y: {
                                                        z: {
                                                          end: true,
                                                        },
                                                      },
                                                    },
                                                  },
                                                },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const finalNodes = await canvas.findAllByText('end');

    expect(finalNodes).toHaveLength(2);
    expect(finalNodes[0]).toBeVisible();
    expect(finalNodes[1]).toBeVisible();
  },
};

export const LongText: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum iaculis est tincidunt, sagittis neque vitae, sodales purus.':
        'Ut lobortis ultricies purus, sit amet porta eros. Suspendisse efficitur quam vitae diam imperdiet feugiat. Etiam vel bibendum elit.',
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const label = await canvas.findByText(
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum iaculis est tincidunt, sagittis neque vitae, sodales purus.',
    );

    expect(label).toBeVisible();

    const value = await canvas.findByText(
      'Ut lobortis ultricies purus, sit amet porta eros. Suspendisse efficitur quam vitae diam imperdiet feugiat. Etiam vel bibendum elit.',
    );

    expect(value).toBeVisible();
  },
};

export const BlueHighlighting: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      name: 'John Doe',
      age: 30,
    },
    getNodeHighlighting: () => 'blue',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const ageElement = await canvas.findByText('age');
    expect(ageElement).toBeVisible();
  },
};

export const PartialBlueHighlighting: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      name: 'John Doe',
      age: 30,
      address: {
        city: 'Paris',
      },
    },
    getNodeHighlighting: (keyPath: string) =>
      keyPath === 'address' ? 'partial-blue' : undefined,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const ageElement = await canvas.findByText('age');
    expect(ageElement).toBeVisible();
  },
};

export const RedHighlighting: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      name: 'John Doe',
      age: 30,
      address: {
        city: 'Paris',
      },
    },
    getNodeHighlighting: () => 'red',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const ageElement = await canvas.findByText('age');
    expect(ageElement).toBeVisible();
  },
};

export const CopyJsonNodeValue: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: {
      name: 'John Doe',
      age: 30,
    },
    onNodeValueClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    const nameValue = await canvas.findByText('John Doe');

    await userEvent.click(nameValue);

    await waitFor(() => {
      expect(args.onNodeValueClick).toHaveBeenCalledWith('John Doe');
    });

    const ageValue = await canvas.findByText('30');

    await userEvent.click(ageValue);

    await waitFor(() => {
      expect(args.onNodeValueClick).toHaveBeenCalledWith('30');
    });
  },
};

export const GroupedRoots: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    entries: [
      { id: 'first-step', label: 'Find company', value: { name: 'Acme' } },
      { id: 'second-step', label: 'Find company', value: { name: 'Example' } },
    ],
    onNodeValueClick: fn(),
  },
};

const onValueContainerClick = fn();
const onValueContainerKeyDown = fn();
const onValueFormSubmit = fn((event: FormEvent) => event.preventDefault());

export const NativeValueActions: Story = {
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
  args: {
    value: 'Copy this value',
    onNodeValueClick: fn(),
  },
  beforeEach: () => {
    onValueContainerClick.mockClear();
    onValueContainerKeyDown.mockClear();
    onValueFormSubmit.mockClear();
  },
  render: (args) => (
    <>
      <Button>Before values</Button>
      <form
        onClick={onValueContainerClick}
        onKeyDown={onValueContainerKeyDown}
        onSubmit={onValueFormSubmit}
      >
        <JsonTree {...args} />
        <fieldset disabled>
          <legend>Unavailable values</legend>
          <JsonTree {...args} entries={undefined} value="Disabled value" />
        </fieldset>
      </form>
      <Button>After values</Button>
    </>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const user = userEvent.setup();
    const value = canvas.getByRole('button', { name: 'Copy this value' });
    const disabledValue = canvas.getByRole('button', {
      name: 'Disabled value',
    });

    await user.click(canvas.getByRole('button', { name: 'Before values' }));
    await user.tab();
    expect(value).toHaveFocus();
    expect(value).toHaveAttribute('type', 'button');
    expect(getComputedStyle(value).outlineStyle).toBe('solid');
    expect(value.getBoundingClientRect().height).toBe(24);
    expect(getComputedStyle(value).paddingInlineStart).toBe('0px');

    await user.keyboard('{Enter}');
    expect(args.onNodeValueClick).toHaveBeenCalledTimes(1);
    await user.keyboard('[Space>]');
    expect(args.onNodeValueClick).toHaveBeenCalledTimes(1);
    await user.keyboard('[/Space]');
    expect(args.onNodeValueClick).toHaveBeenCalledTimes(2);
    expect(onValueContainerKeyDown).toHaveBeenCalledTimes(2);
    await user.click(value);
    expect(args.onNodeValueClick).toHaveBeenCalledTimes(3);
    expect(args.onNodeValueClick).toHaveBeenLastCalledWith('Copy this value');
    expect(onValueContainerClick).toHaveBeenCalledTimes(3);
    expect(value).toHaveFocus();

    await user.click(disabledValue);
    expect(disabledValue).toBeDisabled();
    expect(args.onNodeValueClick).toHaveBeenCalledTimes(3);
    value.focus();
    await user.tab();
    expect(canvas.getByRole('button', { name: 'After values' })).toHaveFocus();
    expect(onValueFormSubmit).not.toHaveBeenCalled();
  },
};
