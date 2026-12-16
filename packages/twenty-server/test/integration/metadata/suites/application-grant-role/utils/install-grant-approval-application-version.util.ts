import { buildGrantApprovalManifest } from 'test/integration/metadata/suites/application-grant-role/utils/build-grant-approval-manifest.util';
import { findApplicationIdByUniversalIdentifier } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';

export const installGrantApprovalApplicationVersion = async ({
  version,
  ...manifestInput
}: Parameters<typeof buildGrantApprovalManifest>[0] & {
  version: string;
}): Promise<string> => {
  const { applicationUniversalIdentifier } = manifestInput;
  const manifest = buildGrantApprovalManifest(manifestInput);

  const tarball = await createAppTarball({
    'manifest.json': JSON.stringify(manifest),
    'package.json': JSON.stringify({
      name: `test-application-grant-approval-${applicationUniversalIdentifier}`,
      version,
    }),
    ...Object.fromEntries(
      manifest.logicFunctions.map(({ builtHandlerPath }) => [
        builtHandlerPath,
        'export const handler = async () => {};',
      ]),
    ),
  });

  const { errors: uploadErrors } = await uploadAppTarball({
    tarballBuffer: tarball,
    universalIdentifier: applicationUniversalIdentifier,
  });

  expect(uploadErrors).toBeUndefined();

  const { errors: installErrors } = await installApplication({
    input: { universalIdentifier: applicationUniversalIdentifier, version },
    expectToFail: false,
  });

  expect(installErrors).toBeUndefined();

  return (await findApplicationIdByUniversalIdentifier({
    universalIdentifier: applicationUniversalIdentifier,
  }))!;
};
