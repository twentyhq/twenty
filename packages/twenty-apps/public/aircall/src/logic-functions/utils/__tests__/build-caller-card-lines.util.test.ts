import { describe, expect, it } from 'vitest';

import { buildCallerCardLines } from 'src/logic-functions/utils/build-caller-card-lines.util';

describe('buildCallerCardLines', () => {
  it('should leave out what the person does not have', () => {
    expect(
      buildCallerCardLines({
        person: { id: 'person-1', name: null, companyId: null },
        companyName: null,
        deal: { id: 'opportunity-1', name: '', stage: 'New' },
        workspaceBaseUrl: 'https://acme.twenty.com',
      }),
    ).toEqual([
      {
        type: 'title',
        text: 'Contact info',
        link: 'https://acme.twenty.com/object/person/person-1',
      },
      { type: 'shortText', label: 'Stage', text: 'New' },
    ]);
  });

  it('should have no links when the workspace has no address', () => {
    const lines = buildCallerCardLines({
      person: { id: 'person-1', name: 'Gary', companyId: 'company-1' },
      companyName: 'Acme',
      deal: null,
      workspaceBaseUrl: undefined,
    });

    expect(lines.map(({ text }) => text)).toEqual([
      'Contact info',
      'Gary',
      'Acme',
    ]);
    expect(lines.every(({ link }) => link === undefined)).toBe(true);
  });
});
