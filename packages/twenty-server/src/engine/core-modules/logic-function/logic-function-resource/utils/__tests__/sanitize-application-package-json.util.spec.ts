import { sanitizeApplicationPackageJson } from 'src/engine/core-modules/logic-function/logic-function-resource/utils/sanitize-application-package-json.util';

describe('sanitizeApplicationPackageJson', () => {
  it('should drop scripts, SDK packages and local-protocol dependencies', () => {
    const sanitizedPackageJson = JSON.parse(
      sanitizeApplicationPackageJson({
        logicFunctionExternalDependencies: null,
        packageJsonContent: JSON.stringify({
          name: 'my-app',
          scripts: { postinstall: 'node setup.js' },
          dependencies: {
            'twenty-sdk': '2.0.0',
            'twenty-client-sdk': '2.0.0',
            '@acme/shared': 'workspace:*',
            '@acme/linked': 'link:../linked',
            '@acme/portal': 'portal:../portal',
            '@acme/file': 'file:../file',
            zod: '^3.23.0',
          },
          optionalDependencies: {
            '@acme/optional': 'workspace:^',
            fsevents: '2.3.3',
          },
          devDependencies: { '@acme/tooling': 'workspace:*' },
        }),
      }),
    );

    expect(sanitizedPackageJson).toEqual({
      name: 'my-app',
      dependencies: { zod: '^3.23.0' },
      optionalDependencies: { fsevents: '2.3.3' },
      devDependencies: { '@acme/tooling': 'workspace:*' },
    });
  });

  it('should keep only the declared external dependencies', () => {
    const packageJsonContent = JSON.stringify({
      dependencies: { sharp: '^0.35.5', zod: '^3.23.0' },
      optionalDependencies: { fsevents: '2.3.3' },
    });

    expect(
      JSON.parse(
        sanitizeApplicationPackageJson({
          packageJsonContent,
          logicFunctionExternalDependencies: ['sharp'],
        }),
      ),
    ).toEqual({
      dependencies: { sharp: '^0.35.5' },
      optionalDependencies: {},
    });
  });

  it('should install nothing when the declared list is empty', () => {
    expect(
      JSON.parse(
        sanitizeApplicationPackageJson({
          packageJsonContent: JSON.stringify({
            dependencies: { zod: '^3.23.0' },
          }),
          logicFunctionExternalDependencies: [],
        }),
      ),
    ).toEqual({ dependencies: {} });
  });
});
