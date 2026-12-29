import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { fromApplicationEntityToFlatApplication } from 'src/engine/core-modules/application/utils/from-application-entity-to-flat-application.util';

describe('fromApplicationEntityToFlatApplication', () => {
  it.each([
    ['its requested role', 'role-id', 'role-universal-identifier'],
    ['null without a requested role', null, null],
    ['null when its requested role is gone', 'deleted-role-id', null],
  ])(
    'resolves the requested role universal identifier to %s',
    (_description, requestedRoleId, expected) => {
      const flatApplication = fromApplicationEntityToFlatApplication({
        applicationEntity: {
          id: 'application-id',
          requestedRoleId,
          agents: [],
        } as unknown as ApplicationEntity,
        roleIdToUniversalIdentifierMap: new Map([
          ['role-id', 'role-universal-identifier'],
        ]),
      });

      expect(flatApplication).toEqual({
        id: 'application-id',
        requestedRoleId,
        requestedRoleUniversalIdentifier: expected,
      });
    },
  );
});
