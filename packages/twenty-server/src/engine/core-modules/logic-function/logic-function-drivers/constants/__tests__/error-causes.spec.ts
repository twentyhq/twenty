import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const ERROR_CAUSES_MODULE_URL = pathToFileURL(
  join(__dirname, '..', 'executor', 'error-causes.mjs'),
).href;

const SCENARIO = `
import { appendCausesToErrorMessage } from '${ERROR_CAUSES_MODULE_URL}';

const report = (error) => appendCausesToErrorMessage(error).message;

const refusedConnection = new AggregateError(
  [new Error('connect ECONNREFUSED ::1:3000'), new Error('connect ECONNREFUSED 127.0.0.1:3000')],
  '',
);
refusedConnection.code = 'ECONNREFUSED';

const throwingCause = new Error('outer');
Object.defineProperty(throwingCause, 'cause', {
  get() {
    throw new Error('getter');
  },
});

console.log(
  JSON.stringify({
    withoutCause: report(new Error('plain')),
    refusedConnection: report(new TypeError('fetch failed', { cause: refusedConnection })),
    deepChain: report(
      new Error('level 0', {
        cause: new Error('level 1', {
          cause: new Error('level 2', {
            cause: new Error('level 3', { cause: new Error('level 4') }),
          }),
        }),
      }),
    ),
    longCause: report(new Error('outer', { cause: new Error('x'.repeat(2000)) })),
    nonErrorCause: report(new Error('outer', { cause: 'reason' })),
    throwingCause: report(throwingCause),
    thrownString: appendCausesToErrorMessage('not an error'),
  }),
);
`;

describe('appendCausesToErrorMessage', () => {
  it('appends a bounded cause chain to the message', async () => {
    const { stdout } = await promisify(execFile)(process.execPath, [
      '--input-type=module',
      '--eval',
      SCENARIO,
    ]);
    const reports = JSON.parse(stdout);

    expect(reports).toMatchObject({
      withoutCause: 'plain',
      refusedConnection:
        'fetch failed; caused by AggregateError [ECONNREFUSED]; caused by Error: connect ECONNREFUSED ::1:3000',
      deepChain:
        'level 0; caused by Error: level 1; caused by Error: level 2; caused by Error: level 3',
      nonErrorCause: 'outer; caused by reason',
      throwingCause: 'outer',
      thrownString: 'not an error',
    });
    expect(reports.longCause).toBe(
      `outer; caused by Error: ${'x'.repeat(500 - 'Error: '.length)}`,
    );
  });
});
