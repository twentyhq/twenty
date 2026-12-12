import { FormAdvancedTextFieldInput } from '@/advanced-text-editor/components/FormAdvancedTextFieldInput';
import { type AdvancedTextEditorProfile } from '@/advanced-text-editor/types/AdvancedTextEditorProfile';
import { buildFullRichTextWithVariableTagExtensions } from '@/advanced-text-editor/utils/buildFullRichTextExtensions';
import { FullScreenModal } from '@/ui/layout/fullscreen/components/FullScreenModal';
import { WorkflowVariablePicker } from '@/workflow/workflow-variables/components/WorkflowVariablePicker';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { HttpResponse, graphql } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { TIPTAP_DOCUMENT_SCHEMA_VERSION } from 'twenty-shared/utils';
import { ComponentDecorator } from 'twenty-ui/testing';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { WorkflowStepActionDrawerDecorator } from '~/testing/decorators/WorkflowStepActionDrawerDecorator';
import { WorkflowStepDecorator } from '~/testing/decorators/WorkflowStepDecorator';
import { WorkspaceDecorator } from '~/testing/decorators/WorkspaceDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { getWorkflowNodeIdMock } from '~/testing/mock-data/workflow';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { type VariableSelection } from '@/ui/input/types/VariableSelection';

const STORY_FORM_EDITOR_PROFILE = {
  chrome: 'field',
  variant: 'app',
  minHeight: 340,
  enableFullScreen: true,
  buildExtensions: buildFullRichTextWithVariableTagExtensions,
} satisfies AdvancedTextEditorProfile;

const StoryVariablePicker = ({
  onVariableSelect,
}: {
  onVariableSelect: (variableSelection: VariableSelection) => void;
}) => (
  <button
    onClick={() => onVariableSelect({ rawVariableName: '{{firstName}}' })}
  >
    Variable
  </button>
);

const DEFAULT_PROPS = {
  label: 'Advanced Text Field',
  placeholder: 'Enter your content...',
  defaultValue: '',
  onChange: fn(),
  readonly: false,
  profile: STORY_FORM_EDITOR_PROFILE,
};

const RICH_CONTENT_VALUE = JSON.stringify({
  type: 'doc',
  attrs: { schemaVersion: TIPTAP_DOCUMENT_SCHEMA_VERSION },
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'Welcome!' }],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Dear ' },
        {
          type: 'variableTag',
          attrs: { variable: '{{firstName}}' },
        },
        { type: 'text', text: ',' },
      ],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Thank you for joining us! We are ' },
        {
          type: 'text',
          marks: [{ type: 'bold' }],
          text: 'excited',
        },
        { type: 'text', text: ' to have you on board.' },
      ],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Visit our ' },
        {
          type: 'text',
          marks: [{ type: 'link', attrs: { href: 'https://twenty.com' } }],
          text: 'website',
        },
        { type: 'text', text: ' to get started.' },
      ],
    },
  ],
});

const meta: Meta<typeof FormAdvancedTextFieldInput> = {
  title: 'Modules/AdvancedTextEditor/FormAdvancedTextFieldInput',
  component: FormAdvancedTextFieldInput,
  parameters: {
    msw: {
      handlers: [
        ...graphqlMocks.handlers,
        graphql.query('FindManyWorkflows', () => {
          return HttpResponse.json({
            data: {
              workflows: [
                {
                  id: getWorkflowNodeIdMock(),
                  name: 'Test Workflow',
                  __typename: 'Workflow',
                },
              ],
            },
          });
        }),
      ],
    },
  },
  decorators: [
    WorkflowStepActionDrawerDecorator,
    WorkflowStepDecorator,
    ComponentDecorator,
    ObjectMetadataItemsDecorator,
    ToastDecorator,
    MemoryRouterDecorator,
    WorkspaceDecorator,
  ],
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    ...DEFAULT_PROPS,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Advanced Text Field')).toBeVisible();
    expect(await canvas.findByRole('textbox')).toBeVisible();
  },
};

export const WithRichContent: Story = {
  args: {
    ...DEFAULT_PROPS,
    label: 'Rich Text Content',
    defaultValue: RICH_CONTENT_VALUE,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Rich Text Content')).toBeVisible();
    expect(await canvas.findByText('Welcome!')).toBeVisible();
    expect(await canvas.findByText('excited')).toBeVisible();
    expect(await canvas.findByText('website')).toBeVisible();
  },
};

export const ReadOnly: Story = {
  args: {
    ...DEFAULT_PROPS,
    label: 'Read Only Field',
    defaultValue: RICH_CONTENT_VALUE,
    readonly: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Read Only Field')).toBeVisible();
    expect(await canvas.findByText('Welcome!')).toBeVisible();
  },
};

export const WithError: Story = {
  args: {
    ...DEFAULT_PROPS,
    label: 'Field with Error',
    error: 'This field is required',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Field with Error')).toBeVisible();
    expect(await canvas.findByText('This field is required')).toBeVisible();
  },
};

export const WithHint: Story = {
  args: {
    ...DEFAULT_PROPS,
    label: 'Field with Hint',
    hint: 'You can use variables, format text, and add images to your content.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Field with Hint')).toBeVisible();
    expect(
      await canvas.findByText(
        'You can use variables, format text, and add images to your content.',
      ),
    ).toBeVisible();
  },
};

export const Interactive: Story = {
  args: {
    ...DEFAULT_PROPS,
    label: 'Interactive Field',
    placeholder: 'Start typing to see the editor in action...',
    onEditorReady: fn(),
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    expect(await canvas.findByText('Interactive Field')).toBeVisible();

    const editor = await canvas.findByRole('textbox');
    expect(editor).toBeVisible();
    expect(args.onEditorReady).toHaveBeenCalledTimes(1);

    await userEvent.click(editor);
    await userEvent.type(editor, 'Hello World!');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Expand to full screen' }),
    );

    const fullScreenEditor = await body.findByRole('textbox');

    await expect(fullScreenEditor).toHaveTextContent('Hello World!');
    await userEvent.type(fullScreenEditor, ' Still working.');
    await userEvent.click(body.getByRole('button', { name: 'Close page' }));
    await expect(await canvas.findByRole('textbox')).toHaveTextContent(
      'Hello World! Still working.',
    );
    await expect(args.onEditorReady).toHaveBeenCalledTimes(1);
  },
};

export const WithVariablePicker: Story = {
  args: {
    ...DEFAULT_PROPS,
    label: 'Field with Variable Picker',
    VariablePicker: StoryVariablePicker,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Field with Variable Picker')).toBeVisible();
    expect(await canvas.findByRole('textbox')).toBeVisible();
  },
};

export const WithoutVariablePicker: Story = {
  args: {
    ...DEFAULT_PROPS,
    label: 'Field without Variable Picker',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText('Field without Variable Picker'),
    ).toBeVisible();
    expect(await canvas.findByRole('textbox')).toBeVisible();
  },
};

export const WorkflowVariablesInFullScreen: Story = {
  args: {
    ...DEFAULT_PROPS,
    VariablePicker: WorkflowVariablePicker,
    enableFullScreen: false,
  },
  render: (args) => (
    <FullScreenModal links={[{ children: 'Text Editor' }]} onClose={fn()}>
      <FormAdvancedTextFieldInput {...args} />
    </FullScreenModal>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const editor = await canvas.findByRole('textbox');

    await userEvent.click(editor);
    await userEvent.type(editor, 'Hello ');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Insert variable' }),
    );
    const search = await body.findByRole('searchbox');
    await userEvent.type(search, 'name');
    await userEvent.keyboard('{Enter}');

    await waitFor(() =>
      expect(body.queryByRole('searchbox')).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(editor).toHaveFocus());
    await waitFor(() => expect(within(editor).getByText('name')).toBeVisible());
    await userEvent.keyboard('!');

    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(
        expect.stringContaining('"text":"!"'),
      ),
    );
    await userEvent.click(
      canvas.getByRole('button', { name: 'Insert variable' }),
    );
    await body.findByRole('searchbox');
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(
        canvas.getByRole('button', { name: 'Insert variable' }),
      ).toHaveFocus(),
    );
    await expect(editor).toBeVisible();
  },
};

export const WithLongContent: Story = {
  args: {
    ...DEFAULT_PROPS,
    label: 'Field with Long Content',
    defaultValue: JSON.stringify({
      type: 'doc',
      attrs: { schemaVersion: TIPTAP_DOCUMENT_SCHEMA_VERSION },
      content: Array.from({ length: 20 }, (_, i) => ({
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: `This is paragraph ${i + 1}. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.`,
          },
        ],
      })),
    }),
  },
};

export const CustomSize: Story = {
  args: {
    ...DEFAULT_PROPS,
    label: 'Custom Size Field',
    minHeight: 300,
    placeholder: 'This field has custom dimensions...',
  },
};

export const DisabledFullScreen: Story = {
  args: {
    ...DEFAULT_PROPS,
    label: 'Field without Full Screen',
    enableFullScreen: false,
  },
};
