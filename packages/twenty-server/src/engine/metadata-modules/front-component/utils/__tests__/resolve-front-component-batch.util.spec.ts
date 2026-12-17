import { type FrontComponentDTO } from 'src/engine/metadata-modules/front-component/dtos/front-component.dto';
import { resolveFrontComponentBatch } from 'src/engine/metadata-modules/front-component/utils/resolve-front-component-batch.util';

const first = { id: 'first', applicationId: 'app' } as FrontComponentDTO;
const second = { id: 'second', applicationId: 'app' } as FrontComponentDTO;
const third = { id: 'third', applicationId: 'other' } as FrontComponentDTO;

describe('resolveFrontComponentBatch', () => {
  it('keeps missing slots and shares variables only within one app and request', async () => {
    const loadVariables = jest.fn(async (applicationId: string) => ({
      applicationId,
    }));
    const result = await Promise.all(
      resolveFrontComponentBatch({
        frontComponents: [first, null, third, second],
        loadVariables,
      }),
    );

    expect(result).toEqual([
      { ...first, applicationVariables: { applicationId: 'app' } },
      null,
      { ...third, applicationVariables: { applicationId: 'other' } },
      { ...second, applicationVariables: { applicationId: 'app' } },
    ]);
    expect(loadVariables).toHaveBeenCalledTimes(2);

    const next = await Promise.all(
      resolveFrontComponentBatch({
        frontComponents: [first],
        loadVariables: async () => ({ value: 'another user' }),
      }),
    );

    expect(next).toEqual([
      { ...first, applicationVariables: { value: 'another user' } },
    ]);
  });

  it('keeps other apps available when one application fails', async () => {
    const error = new Error('Unavailable');
    const results = await Promise.allSettled(
      resolveFrontComponentBatch({
        frontComponents: [first, third],
        loadVariables: async (applicationId) => {
          if (applicationId === 'app') {
            throw error;
          }

          return {};
        },
      }),
    );

    expect(results).toEqual([
      { status: 'rejected', reason: error },
      { status: 'fulfilled', value: { ...third, applicationVariables: {} } },
    ]);
  });
});
