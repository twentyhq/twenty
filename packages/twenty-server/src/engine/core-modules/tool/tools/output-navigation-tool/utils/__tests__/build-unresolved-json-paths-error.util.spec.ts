import { EXTRACT_JSON_PATHS_MAX_ERROR_LENGTH } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/extract-json-paths-max-error-length.constant';
import { buildUnresolvedJsonPathsError } from 'src/engine/core-modules/tool/tools/output-navigation-tool/utils/build-unresolved-json-paths-error.util';

describe('buildUnresolvedJsonPathsError', () => {
  it('lists every unresolved path with its reason', () => {
    expect(
      buildUnresolvedJsonPathsError([
        { path: '$.records', error: 'Key "records" not found.' },
        { path: '$.result[9]', error: 'Index 9 is out of range' },
      ]),
    ).toBe(
      'Could not resolve any path. $.records: Key "records" not found. $.result[9]: Index 9 is out of range',
    );
  });

  it('stops listing paths once the error would grow past the maximum length', () => {
    const reason = 'x'.repeat(EXTRACT_JSON_PATHS_MAX_ERROR_LENGTH / 2);

    const unresolvedPathsError = buildUnresolvedJsonPathsError([
      { path: '$.first', error: reason },
      { path: '$.second', error: reason },
      { path: '$.third', error: reason },
    ]);

    expect(unresolvedPathsError).toContain('$.first');
    expect(unresolvedPathsError).not.toContain('$.second');
    expect(unresolvedPathsError).toContain(
      '... (2 more unresolved paths in results)',
    );
  });
});
