import type z from 'zod';

import { type formFlashChatFormSchema } from '@/ai/schemas/form-flash-chat-form-schema';

export type FormFlashChatForm = z.infer<typeof formFlashChatFormSchema>;

export type FormFlashChatEditableField =
  FormFlashChatForm['editableFields'][number];

export type FormFlashChatValidationError =
  FormFlashChatForm['validationErrors'][number];
