import { type GetChatMessagesQuery } from '~/generated-metadata/graphql';

export type AiChatFollowUp = GetChatMessagesQuery['chatFollowUps'][number];
