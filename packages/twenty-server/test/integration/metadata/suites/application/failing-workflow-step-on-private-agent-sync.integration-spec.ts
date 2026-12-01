import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { WORKSPACE_CUSTOM_APPLICATION_NAME } from 'src/engine/core-modules/application/constants/workspace-custom-application.constant';

describe('workspace Custom application sync of a workflow step on a private agent', () => {
  let customApplicationUniversalIdentifier: string;
  let privateAgent: { id: string; universalIdentifier: string } | undefined;

  beforeAll(async () => {
    const { data: applicationsData } = await findManyApplications({
      expectToFail: false,
    });
    const customApplication = applicationsData.findManyApplications.find(
      ({ name }) => name === WORKSPACE_CUSTOM_APPLICATION_NAME,
    );

    jestExpectToBeDefined(customApplication);
    customApplicationUniversalIdentifier =
      customApplication.universalIdentifier;

    const { data } = await createOneAgent({
      expectToFail: false,
      input: {
        label: 'Private agent behind a workflow step',
        prompt: 'Private agent prompt',
        modelId: TEST_AI_MODEL_ID,
        responseFormat: { type: 'text' },
        isPrivate: true,
      },
      gqlFields: 'id universalIdentifier',
    });

    privateAgent = data.createOneAgent;
  });

  afterAll(async () => {
    if (!isDefined(privateAgent)) {
      return;
    }

    await deleteOneAgent({
      expectToFail: false,
      input: { id: privateAgent.id },
    });
  });

  it('refuses a workflow step that names a private agent', async () => {
    jestExpectToBeDefined(privateAgent);

    const { data: exportData } = await exportApplication({
      universalIdentifier: customApplicationUniversalIdentifier,
      expectToFail: false,
    });
    const { manifest } = exportData.exportApplication;
    const stepUniversalIdentifier = v4();

    const { errors } = await syncApplication({
      manifest: {
        ...manifest,
        agents: [
          ...manifest.agents,
          {
            universalIdentifier: privateAgent.universalIdentifier,
            name: 'borrowed-agent',
            label: 'Borrowed agent',
            prompt: 'Borrowed prompt',
            responseFormat: { type: 'text' },
          },
        ],
        workflows: [
          ...(manifest.workflows ?? []),
          {
            universalIdentifier: v4(),
            name: 'Run a borrowed agent',
            version: {
              trigger: {
                universalIdentifier: v4(),
                type: 'MANUAL',
                nextStepIds: [stepUniversalIdentifier],
              },
              steps: [
                {
                  universalIdentifier: stepUniversalIdentifier,
                  name: 'Ask the borrowed agent',
                  type: 'AI_AGENT',
                  nextStepIds: [],
                  input: {
                    agentUniversalIdentifier: privateAgent.universalIdentifier,
                    prompt: 'Summarize the record',
                  },
                },
              ],
            },
          },
        ],
      },
      dryRun: true,
      expectToFail: true,
    });

    expect(errors?.[0]?.message).toContain(
      `missing application agent ${privateAgent.universalIdentifier}`,
    );
  }, 60000);
});
