import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

import { LOGIC_FUNCTION_ERROR_CAUSE_SEPARATOR } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/logic-function-error-cause-separator.constant';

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

const rethrownError = new TypeError('fetch failed', { cause: new Error('refused') });
appendCausesToErrorMessage(rethrownError);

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
    rethrownError: report(rethrownError),
    nonErrorCause: report(new Error('outer', { cause: 'reason' })),
    throwingCause: report(throwingCause),
    thrownString: appendCausesToErrorMessage('not an error'),
  }),
);
`;

describe('appendCausesToErrorMessage', () => {
  it('appends a cause chain to the message once', async () => {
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
    expect(reports.rethrownError).toBe(
      'fetch failed; caused by Error: refused',
    );
    expect(
      reports.deepChain.split(LOGIC_FUNCTION_ERROR_CAUSE_SEPARATOR),
    ).toHaveLength(4);
  });
});
