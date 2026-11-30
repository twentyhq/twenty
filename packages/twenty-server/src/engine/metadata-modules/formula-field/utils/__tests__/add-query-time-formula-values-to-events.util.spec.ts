import { type ObjectRecordEvent } from 'twenty-shared/database-events';

import {
  FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
  FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK,
} from 'src/engine/metadata-modules/formula-field/__mocks__/formula-field-flat-entity-maps.mock';
import { addQueryTimeFormulaValuesToEvents } from 'src/engine/metadata-modules/formula-field/utils/add-query-time-formula-values-to-events.util';

const buildEvent = (properties: ObjectRecordEvent['properties']) =>
  ({
    eventId: 'event',
    recordId: 'gadget-1',
    properties,
  }) as ObjectRecordEvent;

const UPDATE_PROPERTIES = {
  before: { id: 'gadget-1', price: 2 },
  after: { id: 'gadget-1', price: 3 },
  updatedFields: ['price'],
  diff: { price: { before: 2, after: 3 } },
};
const UPDATE_EVENT = buildEvent(UPDATE_PROPERTIES);

describe('addQueryTimeFormulaValuesToEvents', () => {
  it('should add the query-time formulas the reader computes to the record after the write', async () => {
    const find = jest
      .fn()
      .mockResolvedValue([{ id: 'gadget-1', price: 3, total: 15, name: 'X' }]);

    const [event] = await addQueryTimeFormulaValuesToEvents({
      events: [UPDATE_EVENT],
      repository: { find },
      flatObjectMetadata: FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK,
      flatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
    });

    expect(event.properties).toEqual({
      ...UPDATE_PROPERTIES,
      after: { id: 'gadget-1', price: 3, total: 15 },
    });
    expect(UPDATE_PROPERTIES.after).toEqual({ id: 'gadget-1', price: 3 });
  });

  it('should leave an event whose record the reader cannot read as it is', async () => {
    const events = await addQueryTimeFormulaValuesToEvents({
      events: [UPDATE_EVENT],
      repository: { find: jest.fn().mockResolvedValue([]) },
      flatObjectMetadata: FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK,
      flatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
    });

    expect(events).toEqual([UPDATE_EVENT]);
  });

  it('should not read records that no longer exist', async () => {
    const find = jest.fn();
    const destroyEvent = buildEvent({ before: { id: 'gadget-1', price: 2 } });

    expect(
      await addQueryTimeFormulaValuesToEvents({
        events: [destroyEvent],
        repository: { find },
        flatObjectMetadata: FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK,
        flatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
      }),
    ).toEqual([destroyEvent]);
    expect(find).not.toHaveBeenCalled();
  });
});
