import { randomUUID } from 'node:crypto';

import { APICallError } from '@ai-sdk/provider';
import gql from 'graphql-tag';
import {
  answerWith,
  mockScriptedAiModel,
  SCRIPTED_MODEL_USAGE,
} from 'test/integration/ai/utils/mock-scripted-ai-model.util';
import { stopGenerateQueryFactory } from 'test/integration/ai/utils/stop-generate-query-factory.util';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type ScriptedModelResponse } from 'test/utils/scripted-model-response.type';

import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { AGENT_RUN_STOPPED_ERROR } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-run-stopped-error.constant';
import { type AiBillingService } from 'src/engine/metadata-modules/ai/ai-billing/services/ai-billing.service';
import { SettingsFormAiFormType } from 'src/engine/metadata-modules/ai/ai-settings-form/enums/settings-form-ai-form-type.enum';

const WAIT_TIMEOUT_MS = 10_000;

const FORM = {
  editableFields: [
    { name: 'label', label: 'Label', type: 'TEXT', isNullable: false },
    { name: 'icon', label: 'Icon', type: 'ICON', isNullable: true },
  ],
  values: { label: '', icon: null },
  validationErrors: [],
  context: { objectNameSingular: 'company', fieldType: 'DATE' },
};

const callTool = ({
  toolName,
  input,
}: {
  toolName: string;
  input: object;
}): ScriptedModelResponse => ({
  content: [
    {
      type: 'tool-call',
      toolCallId: `${toolName}-1`,
      toolName,
      input: JSON.stringify(input),
    },
  ],
  finishReason: { unified: 'tool-calls', raw: undefined },
  usage: SCRIPTED_MODEL_USAGE,
});

const runSettingsFormAi = ({
  runId = randomUUID(),
  formType = SettingsFormAiFormType.FIELD,
}: {
  runId?: string;
  formType?: SettingsFormAiFormType;
} = {}) =>
  makeMetadataApiRequest({
    query: gql`
      mutation RunSettingsFormAi($input: RunSettingsFormAiInput!) {
        runSettingsFormAi(input: $input) {
          success
          text
          error
          runId
          formUpdate
          usage {
            inputTokens
            outputTokens
          }
        }
      }
    `,
    variables: {
      input: {
        runId,
        formType,
        messages: [{ role: 'user', content: 'Add a renewal date' }],
        form: FORM,
        modelId: TEST_AI_MODEL_ID,
      },
    },
  }).then((response) => response.body);

describe('runSettingsFormAi mutation (integration)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('offers the form type its metadata tools and the form update tool, and nothing else', async () => {
    const offeredToolNamesByCall = mockScriptedAiModel(() =>
      answerWith('Which date?'),
    );

    await runSettingsFormAi({ formType: SettingsFormAiFormType.FIELD });
    await runSettingsFormAi({ formType: SettingsFormAiFormType.OBJECT });

    expect(offeredToolNamesByCall.map((toolNames) => toolNames.sort())).toEqual(
      [
        [
          'list_fields',
          'list_objects',
          'update_form_fields',
          'validate_formula_expression',
        ],
        ['update_form_fields'],
      ],
    );
  });

  it('returns the reply with the fields the assistant set, its run and usage', async () => {
    const runId = randomUUID();

    mockScriptedAiModel(({ callIndex }) =>
      callIndex === 0
        ? callTool({
            toolName: 'update_form_fields',
            input: { label: 'Renewal date', icon: 'IconCalendar' },
          })
        : answerWith('I named the field Renewal date.'),
    );

    const body = await runSettingsFormAi({ runId });

    expect(body.errors).toBeUndefined();
    expect(body.data.runSettingsFormAi).toEqual({
      success: true,
      text: 'I named the field Renewal date.',
      error: null,
      runId,
      formUpdate: { label: 'Renewal date', icon: 'IconCalendar' },
      usage: { inputTokens: 24, outputTokens: 6 },
    });
  });

  it('bills the run as chat usage', async () => {
    const aiBillingService =
      getAppProviderByClassName<AiBillingService>('AiBillingService');
    const assertAiExecutionAllowed = jest.spyOn(
      aiBillingService,
      'assertAiExecutionAllowed',
    );
    const recordStepsUsage = jest.spyOn(aiBillingService, 'recordStepsUsage');

    mockScriptedAiModel(() => answerWith('Which date?'));

    await runSettingsFormAi();

    expect(assertAiExecutionAllowed).toHaveBeenCalledTimes(1);
    expect(assertAiExecutionAllowed).toHaveBeenCalledWith(
      expect.objectContaining({
        operationType: UsageOperationType.AI_CHAT_TOKEN,
      }),
    );
    expect(recordStepsUsage).toHaveBeenCalledTimes(1);
    expect(recordStepsUsage).toHaveBeenCalledWith(
      expect.objectContaining({
        operationType: UsageOperationType.AI_CHAT_TOKEN,
        webSearchOperationType: UsageOperationType.WEB_SEARCH,
      }),
    );
  });

  it('reads metadata with the access of the member who asked', async () => {
    let toolResult = '';

    mockScriptedAiModel(({ callIndex, options: { prompt } }) => {
      if (callIndex === 0) {
        return callTool({ toolName: 'list_objects', input: {} });
      }

      toolResult = JSON.stringify(
        prompt.filter((message) => message.role === 'tool'),
      );

      return answerWith('Done');
    });

    const body = await runSettingsFormAi();

    expect(body.data.runSettingsFormAi).toMatchObject({ success: true });
    expect(toolResult).toContain('company');
    expect(toolResult).not.toContain('not available');
  });

  it('reports a failing model in the result and applies nothing to the form', async () => {
    mockScriptedAiModel(({ callIndex }) =>
      callIndex === 0
        ? callTool({
            toolName: 'update_form_fields',
            input: { label: 'Renewal date' },
          })
        : {
            ...answerWith(''),
            streamError: new APICallError({
              message: 'Invalid request',
              url: 'https://provider.test',
              requestBodyValues: {},
              statusCode: 400,
            }),
          },
    );

    const body = await runSettingsFormAi();

    expect(body.errors).toBeUndefined();
    expect(body.data.runSettingsFormAi).toMatchObject({
      success: false,
      text: null,
      error: expect.stringContaining('Invalid request'),
      formUpdate: {},
      usage: { inputTokens: 12, outputTokens: 3 },
    });
  });

  it('refuses a run id that was already used', async () => {
    const runId = randomUUID();

    mockScriptedAiModel(() => answerWith('Which date?'));

    await runSettingsFormAi({ runId });

    const body = await runSettingsFormAi({ runId });

    expect(body.errors[0].message).toBe(
      `Run ${runId} already exists; pass a new runId`,
    );
  });

  it('stops through stopGenerate and applies nothing to the form', async () => {
    const runId = randomUUID();
    let isModelWaiting = false;

    mockScriptedAiModel(({ callIndex, options: { abortSignal } }) =>
      callIndex === 0
        ? callTool({
            toolName: 'update_form_fields',
            input: { label: 'Renewal date' },
          })
        : new Promise((_resolve, reject) => {
            isModelWaiting = true;
            abortSignal?.addEventListener(
              'abort',
              () => reject(abortSignal.reason),
              { once: true },
            );
          }),
    );

    const run = runSettingsFormAi({ runId });
    const startedAt = Date.now();

    while (!isModelWaiting) {
      if (Date.now() - startedAt > WAIT_TIMEOUT_MS) {
        throw new Error('Timed out waiting for the run');
      }

      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    await makeMetadataApiRequest(stopGenerateQueryFactory({ runId }));

    expect((await run).data.runSettingsFormAi).toMatchObject({
      success: false,
      error: AGENT_RUN_STOPPED_ERROR,
      runId,
      formUpdate: {},
    });
  });
});
