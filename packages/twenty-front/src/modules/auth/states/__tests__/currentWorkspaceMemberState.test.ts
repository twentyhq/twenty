import { createStore } from 'jotai';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

it('syncs preferences across tabs and keeps record fields local to the signed-in member', () => {
  const store = createStore();
  const { atom, key } = currentWorkspaceMemberState;
  const member = mockedWorkspaceMemberData;
  const recordFields = { id: member.id, region: 'west' };
  const sync = (id: string) =>
    window.dispatchEvent(
      new StorageEvent('storage', {
        key,
        storageArea: localStorage,
        newValue: JSON.stringify({
          ...member,
          id,
          timeZone: 'Europe/Paris',
          recordFields: { id, region: 'untrusted' },
        }),
      }),
    );

  store.set(atom, { ...member, recordFields });
  const unsubscribe = store.sub(atom, () => {});

  expect(store.get(atom)?.recordFields).toEqual(recordFields);
  sync(member.id);
  expect(store.get(atom)).toMatchObject({
    timeZone: 'Europe/Paris',
    recordFields,
  });
  sync('other-member');
  expect(store.get(atom)?.recordFields).toBeUndefined();

  unsubscribe();
  localStorage.removeItem(key);
});
