import type { ToolSet } from 'ai';

/**
 * The browser tools, as the platform agent sees them.
 *
 * The same `ToolSet` that drove the local agent loop is published to the agent
 * as `client_tools` and executed here when it calls one — so a tool is defined
 * once, in `tools.ts`, and its schema cannot drift from its implementation.
 */

/** An OpenAI-style function definition, as sent in `client_tools`. */
export interface ClientToolDefinition {
  type: 'function';
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
}

/** The `value` of a `client_tool_call` frame. */
export interface ClientToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  generation_id: string;
  timeout_seconds?: number;
}

/**
 * Names must not collide with the agent's own tools or the built-ins
 * (`execute`, `glob`, `read_file`, …), and a collision is only found while the
 * agent is built — an error frame mid-turn. Prefixing every name avoids the
 * question, and says where the tool runs.
 */
export const CLIENT_TOOL_PREFIX = 'browser_';

/** The backend's own limits, which refuse the turn rather than the tool. */
export const MAX_CLIENT_TOOLS = 32;
const NAME_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_DESCRIPTION_CHARS = 1024;

export const publishedName = (local: string) => `${CLIENT_TOOL_PREFIX}${local}`;

/** The `tools.ts` key behind a published name, or null if it is not ours. */
export function localName(published: string): string | null {
  return published.startsWith(CLIENT_TOOL_PREFIX)
    ? published.slice(CLIENT_TOOL_PREFIX.length)
    : null;
}

/** The AI SDK wraps a plain JSON Schema; `client_tools` wants it unwrapped. */
function parametersOf(inputSchema: unknown): Record<string, unknown> {
  const wrapped = (inputSchema as { jsonSchema?: unknown } | undefined)
    ?.jsonSchema;
  const schema = (wrapped ?? inputSchema) as
    | Record<string, unknown>
    | undefined;
  if (!schema || schema.type !== 'object') {
    return { type: 'object', properties: {} };
  }
  return schema;
}

/**
 * Publish a tool set. Anything the backend would refuse the whole turn for is
 * dropped here instead: one unusable tool costs its own capability, not the
 * turn.
 */
export function toClientToolDefinitions(
  tools: ToolSet,
): ClientToolDefinition[] {
  const out: ClientToolDefinition[] = [];
  for (const [local, definition] of Object.entries(tools)) {
    const name = publishedName(local);
    if (!NAME_PATTERN.test(name)) continue;
    if (out.length >= MAX_CLIENT_TOOLS) break;

    const description = (definition as { description?: string }).description;
    out.push({
      type: 'function',
      function: {
        name,
        ...(description
          ? { description: description.slice(0, MAX_DESCRIPTION_CHARS) }
          : {}),
        parameters: parametersOf(
          (definition as { inputSchema?: unknown }).inputSchema,
        ),
      },
    });
  }
  return out;
}

/**
 * Run one call against the tool set.
 *
 * Throws when the tool is unknown or fails, which the caller reports as
 * `is_error` — the agent is told what went wrong and can try something else.
 */
export async function runClientTool(
  tools: ToolSet,
  call: ClientToolCall,
  options: { abortSignal?: AbortSignal } = {},
): Promise<unknown> {
  const local = localName(call.name);
  const definition = local ? tools[local] : undefined;
  const execute = (
    definition as
      | { execute?: (args: unknown, ctx: unknown) => unknown }
      | undefined
  )?.execute;

  if (!execute) throw new Error(`No tool named ${call.name} runs here.`);

  return await execute(call.arguments ?? {}, {
    toolCallId: call.id,
    messages: [],
    abortSignal: options.abortSignal,
  });
}
