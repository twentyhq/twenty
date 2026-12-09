import {
  STANDARD_OBJECTS,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-shared/metadata';

import { collectCallStandardUniversalIdentifiers } from 'src/database/commands/upgrade-version-command/2-72/utils/collect-call-standard-universal-identifiers.util';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const getUniversalIdentifiers = (
  entitiesByName: Record<string, { universalIdentifier: string }>,
) =>
  Object.values(entitiesByName).map(
    ({ universalIdentifier }) => universalIdentifier,
  );

describe('collectCallStandardUniversalIdentifiers', () => {
  const { allFlatEntityMaps: standardAllFlatEntityMaps } =
    computeTwentyStandardApplicationAllFlatEntityMaps({
      now: '2026-12-07T00:00:00.000Z',
      workspaceId: '20202020-1111-4111-8111-111111111111',
      twentyStandardApplicationId: '20202020-2222-4222-8222-222222222222',
    });
  const universalIdentifiers = collectCallStandardUniversalIdentifiers({
    standardAllFlatEntityMaps,
  });

  it('collects every field of the call objects and the fields pointing at them', () => {
    expect(universalIdentifiers.fieldMetadata).toEqual(
      expect.arrayContaining([
        ...getUniversalIdentifiers(STANDARD_OBJECTS.call.fields),
        ...getUniversalIdentifiers(STANDARD_OBJECTS.callParticipant.fields),
        ...getUniversalIdentifiers(STANDARD_OBJECTS.callTarget.fields),
        STANDARD_OBJECTS.callRecording.fields.call.universalIdentifier,
        STANDARD_OBJECTS.person.fields.callTargets.universalIdentifier,
        STANDARD_OBJECTS.person.fields.callParticipants.universalIdentifier,
        STANDARD_OBJECTS.company.fields.callTargets.universalIdentifier,
        STANDARD_OBJECTS.opportunity.fields.callTargets.universalIdentifier,
        STANDARD_OBJECTS.workspaceMember.fields.callParticipants
          .universalIdentifier,
      ]),
    );
  });

  it('leaves the fields of other objects alone', () => {
    expect(universalIdentifiers.fieldMetadata).not.toContain(
      STANDARD_OBJECTS.callRecording.fields.title.universalIdentifier,
    );
    expect(universalIdentifiers.fieldMetadata).not.toContain(
      STANDARD_OBJECTS.person.fields.calendarEventTargets.universalIdentifier,
    );
  });

  it('collects the indexes of the call objects and the call recording join index', () => {
    expect([...universalIdentifiers.index].sort()).toEqual(
      [
        ...getUniversalIdentifiers(STANDARD_OBJECTS.call.indexes),
        ...getUniversalIdentifiers(STANDARD_OBJECTS.callParticipant.indexes),
        ...getUniversalIdentifiers(STANDARD_OBJECTS.callTarget.indexes),
        STANDARD_OBJECTS.callRecording.indexes.callIdIndex.universalIdentifier,
      ].sort(),
    );
  });

  it('collects one option per select value', () => {
    expect(universalIdentifiers.fieldMetadataOption).toHaveLength(16);
  });

  it('collects the companion rows of each call object', () => {
    expect(universalIdentifiers.searchFieldMetadata).toHaveLength(3);
    expect(universalIdentifiers.pageLayout).toHaveLength(3);
    expect(universalIdentifiers.pageLayoutTab).toHaveLength(3);
    expect(universalIdentifiers.pageLayoutWidget.length).toBeGreaterThan(0);
    expect(universalIdentifiers.commandMenuItem).toHaveLength(3);
  });

  it('leaves the record pages to the command that creates their views', () => {
    expect(universalIdentifiers.pageLayout).not.toContain(
      STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callRecordPage
        .universalIdentifier,
    );
    expect(universalIdentifiers.pageLayout).not.toContain(
      STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.callParticipantRecordPage
        .universalIdentifier,
    );
  });
});
