import { atom, type Atom } from 'jotai';
import { createContext } from 'react';
import { type AssistantAvatarProps } from 'twenty-ui/components/assistant-avatar';

type AvatarActivity = NonNullable<AssistantAvatarProps['activity']>;

export const AiChatMessageAvatarActivityContext = createContext<
  Atom<AvatarActivity>
>(atom<AvatarActivity>('static'));
