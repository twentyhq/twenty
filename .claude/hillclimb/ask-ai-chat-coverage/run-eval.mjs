#!/usr/bin/env node
import { runChatEval } from '../ask-ai-chat/run-eval.mjs';

runChatEval(new URL('./cases.json', import.meta.url), import.meta.url);
