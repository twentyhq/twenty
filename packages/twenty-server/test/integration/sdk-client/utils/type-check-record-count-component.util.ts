import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { encodeFrontComponentTypeReferencesOrThrow } from 'twenty-shared/front-component-build';

import { type SdkClientArchiveService } from 'src/engine/core-modules/sdk-client/sdk-client-archive.service';
import { getFrontComponentCompilerTypeReferences } from 'src/engine/metadata-modules/ai/ai-front-component/utils/get-front-component-compiler-type-references.util';
import { validateFrontComponentTypesOrThrow } from 'src/engine/metadata-modules/ai/ai-front-component/utils/validate-front-component-types-or-throw.util';

const buildRecordCountComponentSource = (
  namePlural: string,
) => `import { useEffect, useState } from 'react';
import { CoreApiClient } from 'twenty-client-sdk/core';

export const Component = () => {
  const [recordCount, setRecordCount] = useState<number>(0);

  useEffect(() => {
    void new CoreApiClient()
      .query({ ${namePlural}: { totalCount: true } })
      .then((result) =>
        setRecordCount(result.${namePlural}?.totalCount ?? 0),
      );
  }, []);

  return <div>{recordCount}</div>;
};`;

// Type-checks, as the AI front component compiler does, a component that
// counts the records of an object through the application's SDK client.
export const typeCheckRecordCountComponent = async ({
  application,
  namePlural,
}: {
  application: {
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
  };
  namePlural: string;
}) =>
  validateFrontComponentTypesOrThrow({
    source: buildRecordCountComponentSource(namePlural),
    typeReferences: encodeFrontComponentTypeReferencesOrThrow({
      ...getFrontComponentCompilerTypeReferences(),
      ...(await getAppProviderByClassName<SdkClientArchiveService>(
        'SdkClientArchiveService',
      ).getClientTypeReferences(application)),
    }).toString('base64'),
  });
