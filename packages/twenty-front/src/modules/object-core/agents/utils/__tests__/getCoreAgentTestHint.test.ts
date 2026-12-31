import { getCoreAgentTestHint } from '@/object-core/agents/utils/getCoreAgentTestHint';
import { type Trigger } from '@/triggers/types/Trigger';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';
import { buildDefaultRecordEventTriggerSettings } from '@/triggers/utils/buildDefaultRecordEventTriggerSettings';

const PERSON_OBJECT_METADATA_ID = '6f1b5a3e-3c3f-4f4a-9a43-0a7f5d6c2b11';

const getHint = (triggers: Pick<Trigger, 'isActive' | 'settings'>[]) =>
  getCoreAgentTestHint({
    triggers,
    getTriggerDetails: () => 'People',
    getObjectLabelSingular: (objectMetadataId) =>
      objectMetadataId === PERSON_OBJECT_METADATA_ID ? 'Person' : undefined,
  });

describe('getCoreAgentTestHint', () => {
  it('gives no hint to an agent without an active trigger', () => {
    expect(getHint([])).toBeUndefined();
    expect(
      getHint([
        {
          isActive: false,
          settings: buildDefaultCronTriggerSettings('0 9 * * 1'),
        },
      ]),
    ).toBeUndefined();
  });

  it('asks for a scheduled task on a schedule', () => {
    expect(
      getHint([
        {
          isActive: true,
          settings: buildDefaultCronTriggerSettings('0 9 * * 1'),
        },
      ])?.placeholder,
    ).toBe('Do your scheduled task now');
  });

  it('asks for a record of the trigger object on a record trigger', () => {
    const hint = getHint([
      {
        isActive: true,
        settings: buildDefaultRecordEventTriggerSettings({
          objectMetadataId: PERSON_OBJECT_METADATA_ID,
          action: 'created',
        }),
      },
    ]);

    expect(hint?.placeholder).toBe('Describe a person and what changed on it');
    expect(hint?.description).toContain('for People, with that record');
  });

  it('gives no hint for an object the user cannot see', () => {
    expect(
      getHint([
        {
          isActive: true,
          settings: buildDefaultRecordEventTriggerSettings({
            objectMetadataId: 'another-object',
            action: 'created',
          }),
        },
      ]),
    ).toBeUndefined();
  });
});
