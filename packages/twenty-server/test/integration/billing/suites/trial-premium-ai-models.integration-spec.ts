import { randomUUID } from 'node:crypto';

import { addDays, subDays, subHours } from 'date-fns';
import gql from 'graphql-tag';
import { http, HttpResponse } from 'msw';
import {
  quitBillingFixtureRedis,
  refreshCurrentBillingSubscription,
  resetBillingCreditState,
  setupResourceCreditSubscription,
} from 'test/integration/billing/utils/billing-credit-fixtures.util';
import { updateWorkspace } from 'test/integration/graphql/utils/update-workspace.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';
import { mockConfigVariables } from 'test/integration/utils/mock-config-variables.util';
import { AUTO_SELECT_MODEL_ID_BY_TIER } from 'twenty-shared/ai';

import { AI_SDK_OPENAI_COMPATIBLE } from 'src/engine/metadata-modules/ai/ai-models/constants/ai-sdk-package.constant';
import { PREMIUM_AI_MODEL_MIN_INPUT_COST_PER_MILLION_TOKENS } from 'src/engine/metadata-modules/ai/ai-models/constants/premium-ai-model-min-input-cost-per-million-tokens.constant';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const PROVIDER_BASE_URL = 'https://provider.test/v1';
const PREMIUM_MODEL_ID = 'test-provider/premium-model';
const STANDARD_MODEL_ID = 'test-provider/standard-model';

const setSubscription = async ({
  status,
  hasPaymentMethod,
  collectionMethod,
  trialEnd,
}: {
  status: string;
  hasPaymentMethod: boolean | null;
  collectionMethod?: string;
  trialEnd?: Date;
}) => {
  const now = new Date();
  const isTrialing = status === 'trialing';

  await setupResourceCreditSubscription({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    periodStart: subDays(now, 1),
    periodEnd: addDays(now, 6),
    creditAmountMicro: 1_000_000_000,
    status,
    trialStart: isTrialing ? subDays(now, 1) : null,
    trialEnd: trialEnd ?? (isTrialing ? addDays(now, 6) : null),
    collectionMethod,
  });
  await global.testDataSource.query(
    `UPDATE core."billingCustomer" SET "hasPaymentMethod" = $2 WHERE "workspaceId" = $1`,
    [SEED_APPLE_WORKSPACE_ID, hasPaymentMethod],
  );
  await resetBillingCreditState(SEED_APPLE_WORKSPACE_ID);
  await refreshCurrentBillingSubscription(SEED_APPLE_WORKSPACE_ID);
};

const generateText = (modelId: string) =>
  makeRestApiRequest({
    method: 'post',
    path: '/ai/generate-text',
    bearer: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    body: { systemPrompt: 'Answer.', userPrompt: 'Hello', modelId },
  });

describe('premium AI models during a free trial', () => {
  const httpMock = setupHttpMock();

  let calledModelNames: string[];

  beforeEach(() => {
    calledModelNames = [];
    mockConfigVariables({
      AI_PROVIDERS: {
        'test-provider': {
          npm: AI_SDK_OPENAI_COMPATIBLE,
          baseUrl: PROVIDER_BASE_URL,
          apiKey: 'test-key',
          models: [
            {
              name: 'premium-model',
              label: 'Premium model',
              inputCostPerMillionTokens:
                PREMIUM_AI_MODEL_MIN_INPUT_COST_PER_MILLION_TOKENS,
              outputCostPerMillionTokens: 20,
            },
            {
              name: 'standard-model',
              label: 'Standard model',
              inputCostPerMillionTokens: 1,
              outputCostPerMillionTokens: 5,
            },
          ],
        },
      },
      AI_MODELS_DEFAULT_EXTRA_SMART: [PREMIUM_MODEL_ID],
      AI_MODELS_DEFAULT_SMART: [STANDARD_MODEL_ID],
    });

    httpMock.use(
      http.post(
        `${PROVIDER_BASE_URL}/chat/completions`,
        async ({ request }) => {
          const { model } = (await request.json()) as { model: string };

          calledModelNames.push(model);

          return HttpResponse.json({
            id: 'chatcmpl-1',
            created: 0,
            model,
            choices: [
              {
                index: 0,
                message: { role: 'assistant', content: 'Hi' },
                finish_reason: 'stop',
              },
            ],
            usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
          });
        },
      ),
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    try {
      await setSubscription({ status: 'active', hasPaymentMethod: null });
    } finally {
      await quitBillingFixtureRedis();
    }
  });

  it.each([
    ['the trial has no card', { status: 'trialing' }],
    ['the first payment was never completed', { status: 'incomplete' }],
    [
      'the trial just ended without a card',
      { status: 'active', trialEnd: subHours(new Date(), 1) },
    ],
  ])('refuses a premium model when %s', async (_label, subscription) => {
    await setSubscription({ ...subscription, hasPaymentMethod: false });

    const response = await generateText(PREMIUM_MODEL_ID);

    expect(response.status).toBe(403);
    expect(calledModelNames).toEqual([]);
  });

  it('refuses a chat message on a premium model when the trial has no card', async () => {
    await setSubscription({ status: 'trialing', hasPaymentMethod: false });

    const response = await makeMetadataApiRequest({
      query: gql`
        mutation SendChatMessage(
          $threadId: UUID!
          $messageId: UUID!
          $modelId: String
        ) {
          sendChatMessage(
            threadId: $threadId
            messageId: $messageId
            text: "Write a Roblox game"
            modelId: $modelId
          ) {
            queued
          }
        }
      `,
      variables: {
        threadId: randomUUID(),
        messageId: randomUUID(),
        modelId: PREMIUM_MODEL_ID,
      },
    });

    expect(response.body.errors[0].extensions.subCode).toBe(
      'PREMIUM_MODEL_REQUIRES_PAYMENT_METHOD',
    );
  });

  it('falls back to a standard model when a tier defaults to a premium one', async () => {
    await setSubscription({ status: 'trialing', hasPaymentMethod: false });

    const response = await generateText(
      AUTO_SELECT_MODEL_ID_BY_TIER.extraSmart,
    );

    expect(response.status).toBe(201);
    expect(calledModelNames).toEqual(['standard-model']);
  });

  it('falls back to a standard model when a tier is pinned to a premium one', async () => {
    await setSubscription({ status: 'trialing', hasPaymentMethod: false });
    await updateWorkspace({
      data: {
        isAutoModelSelectionEnabled: false,
        aiModelIdByTier: { smart: PREMIUM_MODEL_ID },
      },
    });

    try {
      await generateText(AUTO_SELECT_MODEL_ID_BY_TIER.smart);

      expect(calledModelNames).toEqual(['standard-model']);
    } finally {
      await updateWorkspace({
        data: { isAutoModelSelectionEnabled: true, aiModelIdByTier: {} },
      });
    }
  });

  it.each([
    ['a trial with a card', { status: 'trialing', hasPaymentMethod: true }],
    [
      'a trial paid by invoice',
      {
        status: 'trialing',
        hasPaymentMethod: false,
        collectionMethod: 'SEND_INVOICE',
      },
    ],
    ['a paid plan', { status: 'active', hasPaymentMethod: false }],
  ])('keeps premium models for %s', async (_label, subscription) => {
    await setSubscription(subscription);

    await generateText(PREMIUM_MODEL_ID);
    await generateText(AUTO_SELECT_MODEL_ID_BY_TIER.extraSmart);

    expect(calledModelNames).toEqual(['premium-model', 'premium-model']);
  });
});
