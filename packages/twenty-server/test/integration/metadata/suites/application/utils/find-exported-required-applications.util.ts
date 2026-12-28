import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { type RequiredApplicationManifest } from 'twenty-shared/application';

export const findExportedRequiredApplications = async (
  universalIdentifier: string,
): Promise<RequiredApplicationManifest[] | undefined> => {
  const { data } = await exportApplication({
    universalIdentifier,
    expectToFail: false,
  });

  return data.exportApplication.manifest.application.requiredApplications;
};
