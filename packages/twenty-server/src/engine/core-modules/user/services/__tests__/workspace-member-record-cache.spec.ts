import { WorkspaceMemberRecordCache } from 'src/engine/core-modules/user/services/workspace-member-record-cache';
import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';

const member = (id: string, locale = 'en') =>
  ({ id, locale, userId: id }) as FlatWorkspaceMember;
const identities = { a: member('a'), b: member('b'), c: member('c') };

describe('WorkspaceMemberRecordCache', () => {
  beforeEach(() => {
    jest.useRealTimers();
  });

  it('keeps unrelated records warm across pods after several writes', async () => {
    const versions = new Map<string, string>();
    const storage = {
      mget: jest
        .fn()
        .mockImplementation((keys: string[]) =>
          keys.map((key) => versions.get(key)),
        ),
      msetAndMdel: jest.fn().mockImplementation(({ entries }) => {
        for (const { key, value } of entries) {
          versions.set(key, value);
        }
      }),
    };
    const load = jest.fn(async (ids: string[]) => ids.map((id) => member(id)));
    const pods = [1, 2].map(
      () =>
        new WorkspaceMemberRecordCache('workspace', storage, load, identities),
    );

    for (const pod of pods) {
      await pod.getMany(['a', 'b', 'c']);
    }
    load.mockClear();
    versions.set('workspaceMember:workspace:a', 'new-version');
    versions.delete('workspaceMember:workspace:c');

    for (const pod of pods) {
      expect(await pod.get('b')).toEqual(member('b'));
      load.mockResolvedValueOnce([member('c'), member('a', 'fr')]);
      expect(await pod.getMany(['a', 'b', 'c'])).toEqual({
        a: member('a', 'fr'),
        b: member('b'),
        c: member('c'),
      });
    }
    expect(load.mock.calls).toEqual([[['a', 'c']], [['a', 'c']]]);
  });

  it('rejects stale rows after deletion or reassignment', async () => {
    const storage = {
      msetAndMdel: jest.fn(),
      mget: jest
        .fn()
        .mockResolvedValueOnce(['old', 'old'])
        .mockResolvedValue(['new', 'new']),
    };
    const load = jest
      .fn()
      .mockResolvedValueOnce([member('a'), member('b')])
      .mockResolvedValue([{ ...member('b'), userId: 'other' }]);
    const pod = new WorkspaceMemberRecordCache(
      'workspace',
      storage,
      load,
      identities,
    );

    await pod.getMany(['a', 'b']);
    expect(await pod.getMany(['a', 'b'])).toEqual({});
  });
});
