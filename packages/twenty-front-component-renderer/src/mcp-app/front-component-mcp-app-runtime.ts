import { bootFrontComponentMcpApp } from '@/mcp-app/bootFrontComponentMcpApp';
import { readFrontComponentMcpAppBootConfigOrThrow } from '@/mcp-app/utils/readFrontComponentMcpAppBootConfigOrThrow';

bootFrontComponentMcpApp(readFrontComponentMcpAppBootConfigOrThrow(document));
