import { ToolCategory } from 'twenty-shared/ai';
import {
  IconBook2,
  IconPencil,
  IconPlus,
  IconSearch,
  IconSettingsAutomation,
  IconTool,
  IconUser,
} from 'twenty-ui/icon';

import { type ToolDisplayContext } from '@/ai/types/ToolDisplayContext';
import { getToolIcon } from '@/ai/utils/getToolIcon';

const INDEX_BY_NAME: ToolDisplayContext['indexByName'] = new Map([
  [
    'create_one_person',
    {
      category: ToolCategory.DATABASE_CRUD,
      objectName: 'person',
      operation: 'create_one',
      icon: 'IconUser',
    },
  ],
  [
    'create_complete_workflow',
    { category: ToolCategory.WORKFLOW, icon: 'IconSettingsAutomation' },
  ],
  ['app_custom_tool', { category: ToolCategory.LOGIC_FUNCTION, icon: 'IconX' }],
]);

const ICONS = { IconSettingsAutomation, IconUser };

describe('getToolIcon', () => {
  it('shows the operation of a generic record call', () => {
    expect(
      getToolIcon({
        input: { objectName: 'person', records: [] },
        toolName: 'upsert_records',
        indexByName: INDEX_BY_NAME,
        icons: ICONS,
      }),
    ).toBe(IconPencil);
  });

  it('shows the operation of a per-object record tool over its object icon', () => {
    expect(
      getToolIcon({
        input: {},
        toolName: 'create_one_person',
        indexByName: INDEX_BY_NAME,
        icons: ICONS,
      }),
    ).toBe(IconPlus);
  });

  it('shows the operation of a record call made through execute_tool', () => {
    expect(
      getToolIcon({
        input: {
          toolName: 'find_records',
          arguments: { objectName: 'people' },
        },
        toolName: 'execute_tool',
        indexByName: INDEX_BY_NAME,
        icons: ICONS,
      }),
    ).toBe(IconSearch);
  });

  it('shows the icon the tool index gives a tool', () => {
    expect(
      getToolIcon({
        input: {},
        toolName: 'create_complete_workflow',
        indexByName: INDEX_BY_NAME,
        icons: ICONS,
      }),
    ).toBe(IconSettingsAutomation);
  });

  it('shows the icon of a runtime tool that is not in the tool index', () => {
    expect(
      getToolIcon({
        input: {},
        toolName: 'learn_tools',
        indexByName: INDEX_BY_NAME,
        icons: ICONS,
      }),
    ).toBe(IconBook2);
  });

  it('falls back to the tool icon for a tool named like an object property', () => {
    expect(
      getToolIcon({
        input: {},
        toolName: 'constructor',
        indexByName: INDEX_BY_NAME,
        icons: ICONS,
      }),
    ).toBe(IconTool);
  });

  it('falls back to the tool icon for an unknown icon or tool', () => {
    expect(
      getToolIcon({
        input: {},
        toolName: 'app_custom_tool',
        indexByName: INDEX_BY_NAME,
        icons: ICONS,
      }),
    ).toBe(IconTool);
    expect(
      getToolIcon({
        input: {},
        toolName: 'find_records',
        indexByName: INDEX_BY_NAME,
        icons: ICONS,
      }),
    ).toBe(IconTool);
  });
});
