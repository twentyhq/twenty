import { getEventDefinitionErrors } from 'twenty-shared/application';

import { STANDARD_EVENT_METADATA_DEFINITIONS } from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';

describe('STANDARD_EVENT_METADATA_DEFINITIONS', () => {
  it.each(
    Object.entries(STANDARD_EVENT_METADATA_DEFINITIONS).map(
      ([name, { schema }]) => ({ name, schema }),
    ),
  )('follows the rules of app events: $name', ({ name, schema }) => {
    expect(getEventDefinitionErrors({ name, schema })).toEqual([]);
  });

  it('has unique universal identifiers', () => {
    const universalIdentifiers = Object.values(
      STANDARD_EVENT_METADATA_DEFINITIONS,
    ).map(({ universalIdentifier }) => universalIdentifier);

    expect(new Set(universalIdentifiers).size).toBe(
      universalIdentifiers.length,
    );
  });
});
