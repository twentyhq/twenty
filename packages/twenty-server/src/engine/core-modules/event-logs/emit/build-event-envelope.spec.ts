import {
  buildObjectEventEnvelope,
  buildPageviewEnvelope,
  computeEventContextFields,
} from 'src/engine/core-modules/event-logs/emit/build-event-envelope';

describe('build-event-envelope', () => {
  describe('computeEventContextFields', () => {
    it('keeps defined ids and drops null/undefined', () => {
      expect(
        computeEventContextFields({ workspaceId: 'w', userId: 'u' }),
      ).toEqual({ workspaceId: 'w', userId: 'u' });
      expect(
        computeEventContextFields({ workspaceId: 'w', userId: null }),
      ).toEqual({ workspaceId: 'w' });
      expect(computeEventContextFields()).toEqual({});
    });
  });

  describe('buildObjectEventEnvelope', () => {
    it('stores the record as columns and keeps the other properties', () => {
      const envelope = buildObjectEventEnvelope(
        { workspaceId: 'w' },
        'Object Record Updated',
        {
          recordId: 'record',
          objectMetadataId: 'object',
          updatedFields: ['name'],
          source: 'import',
        },
      );

      expect(envelope.row).toEqual({
        type: 'track',
        version: '1',
        timestamp: expect.any(String),
        workspaceId: 'w',
        event: 'Object Record Updated',
        recordId: 'record',
        objectMetadataId: 'object',
        properties: { updatedFields: ['name'], source: 'import' },
      });
    });
  });

  describe('buildPageviewEnvelope', () => {
    it('tags the envelope with the pageview table and merges context', () => {
      const envelope = buildPageviewEnvelope(
        { workspaceId: 'w', userId: 'u' },
        'home',
        {},
      );

      expect(envelope.table).toBe('pageview');
      expect(envelope.row).toMatchObject({
        workspaceId: 'w',
        userId: 'u',
        type: 'page',
        name: 'home',
      });
    });
  });
});
