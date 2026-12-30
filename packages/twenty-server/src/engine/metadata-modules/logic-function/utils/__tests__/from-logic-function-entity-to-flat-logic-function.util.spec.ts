import { LogicFunctionEntity } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { fromLogicFunctionEntityToFlatLogicFunction } from 'src/engine/metadata-modules/logic-function/utils/from-logic-function-entity-to-flat-logic-function.util';

const APPLICATION_ID = '20202020-0000-4000-8000-000000000001';

describe('fromLogicFunctionEntityToFlatLogicFunction', () => {
  // The 2.58 upgrade deletes the code step functions it sees no trigger on
  it.each([
    { cronTriggerSettings: { pattern: '0 9 * * 1' } },
    { databaseEventTriggerSettings: { eventName: 'company.created' } },
    {
      httpRouteTriggerSettings: {
        path: '/quote',
        httpMethod: 'POST',
        isAuthRequired: true,
      },
    },
  ])('keeps the old trigger column %j', (triggerColumn) => {
    const entity = Object.assign(new LogicFunctionEntity(), {
      id: '20202020-0000-4000-8000-000000000002',
      universalIdentifier: '20202020-0000-4000-8000-000000000003',
      applicationId: APPLICATION_ID,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...triggerColumn,
    });

    expect(
      fromLogicFunctionEntityToFlatLogicFunction({
        entity,
        applicationIdToUniversalIdentifierMap: new Map([
          [APPLICATION_ID, '20202020-0000-4000-8000-000000000004'],
        ]),
      }),
    ).toMatchObject(triggerColumn);
  });
});
