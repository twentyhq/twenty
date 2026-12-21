import { resolveViewChildEntityIds } from 'src/engine/metadata-modules/view/utils/resolve-view-child-entity-ids.util';

describe('resolveViewChildEntityIds', () => {
  it('reads the top-level id a mutation is routed by', () => {
    expect(
      resolveViewChildEntityIds({
        args: { id: 'entity-id' },
        params: undefined,
      }),
    ).toEqual(['entity-id']);
  });

  it('prefers the routed id over one carried in the input', () => {
    expect(
      resolveViewChildEntityIds({
        args: { id: 'routed-entity-id', input: { id: 'other-entity-id' } },
        params: undefined,
      }),
    ).toEqual(['routed-entity-id']);
  });

  it('reads the input id when the mutation takes no top-level id', () => {
    expect(
      resolveViewChildEntityIds({
        args: { input: { id: 'entity-id' } },
        params: undefined,
      }),
    ).toEqual(['entity-id']);
  });

  it('falls back to the REST path parameter', () => {
    expect(
      resolveViewChildEntityIds({ args: {}, params: { id: 'entity-id' } }),
    ).toEqual(['entity-id']);
  });

  it('reads every distinct id of a bulk update', () => {
    expect(
      resolveViewChildEntityIds({
        args: {
          inputs: [{ id: 'entity-1' }, { id: 'entity-2' }, { id: 'entity-1' }],
        },
        params: undefined,
      }),
    ).toEqual(['entity-1', 'entity-2']);
  });

  it('returns an empty array when no id is named', () => {
    expect(
      resolveViewChildEntityIds({ args: { inputs: [] }, params: undefined }),
    ).toEqual([]);
  });

  it('ignores an empty string so it does not pass as a named entity', () => {
    expect(
      resolveViewChildEntityIds({
        args: { id: '', input: { id: 'entity-id' }, inputs: [{ id: '' }] },
        params: undefined,
      }),
    ).toEqual(['entity-id']);
  });

  it('ignores non-string ids', () => {
    expect(
      resolveViewChildEntityIds({
        args: { id: 42, inputs: [{ id: 42 }] },
        params: { id: 'entity-id' },
      }),
    ).toEqual(['entity-id']);
  });
});
