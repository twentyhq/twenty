import { type ModelMessage, type ToolModelMessage } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';

import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { type AgentFileLoaderService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-file-loader.service';
import { AgentFilePartService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-file-part.service';
import { type AgentFileRejectionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-file-rejection.service';
import { type AgentFileDeliveryState } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-file-delivery-state.type';
import { AI_SDK_BEDROCK } from 'src/engine/metadata-modules/ai/ai-models/constants/ai-sdk-package.constant';

const getImageUrl = (index: number) =>
  `https://files.example.com/image-${index}.png`;

const readImage = (index: number): ToolModelMessage => ({
  role: 'tool',
  content: [
    {
      type: 'tool-result',
      toolCallId: `read-${index}`,
      toolName: 'read_file',
      output: {
        type: 'json',
        value: {
          modelInputFile: {
            url: getImageUrl(index),
            filename: `image-${index}.png`,
            mediaType: 'image/png',
          },
        },
      },
    },
  ],
});

const createFileDelivery = () => {
  const deliveryStates: AgentFileDeliveryState[] = [];
  const { prepareFileParts } = new AgentFilePartService(
    { get: () => false } as unknown as TwentyConfigService,
    {
      createRunFileLoader: () => ({
        loadFile: async (url: string) =>
          ({ id: url, size: 1, mimeType: 'image/png' }) as FileEntity,
      }),
    } as unknown as AgentFileLoaderService,
    {
      buildMiddleware: (deliveryState: AgentFileDeliveryState) => {
        deliveryStates.push(deliveryState);

        return { specificationVersion: 'v4' };
      },
    } as unknown as AgentFileRejectionService,
  ).createFileDelivery({
    model: new MockLanguageModelV4(),
    modelConfig: { sdkPackage: AI_SDK_BEDROCK, modalities: ['image'] },
    modelId: 'bedrock-model',
    workspaceId: 'workspace-id',
    operationType: UsageOperationType.AI_CHAT_TOKEN,
    spenders: {} as Parameters<
      AgentFilePartService['createFileDelivery']
    >[0]['spenders'],
  });

  return { prepareFileParts, deliveryState: deliveryStates[0] };
};

const firstStepMessages: ModelMessage[] = [
  { role: 'user', content: 'Read the six images' },
  ...[1, 2, 3, 4, 5].map(readImage),
];

describe('AgentFilePartService', () => {
  it('keeps files sent earlier in the turn when a later read exceeds the file count', async () => {
    const { prepareFileParts } = createFileDelivery();

    const firstStepPrompt = await prepareFileParts(firstStepMessages);
    const secondStepPrompt = await prepareFileParts([
      ...firstStepMessages,
      readImage(6),
    ]);

    expect(secondStepPrompt.slice(0, firstStepPrompt.length)).toEqual(
      firstStepPrompt,
    );
    expect(firstStepPrompt[2]).toMatchObject({
      content: [{}, { type: 'file', data: getImageUrl(1) }],
    });
    expect(secondStepPrompt[secondStepPrompt.length - 1]).toMatchObject({
      content: [{}, { type: 'text' }],
    });
  });

  it('gives the budget of rejected files back to later reads', async () => {
    const { prepareFileParts, deliveryState } = createFileDelivery();

    await prepareFileParts(firstStepMessages);

    [1, 2, 3, 4, 5].forEach((index) =>
      deliveryState.rejectedFileIds.add(getImageUrl(index)),
    );

    const secondStepPrompt = await prepareFileParts([
      ...firstStepMessages,
      readImage(6),
    ]);

    expect(secondStepPrompt[2]).toMatchObject({
      content: [{}, { type: 'text' }],
    });
    expect(secondStepPrompt[secondStepPrompt.length - 1]).toMatchObject({
      content: [{}, { type: 'file', data: getImageUrl(6) }],
    });
  });
});
