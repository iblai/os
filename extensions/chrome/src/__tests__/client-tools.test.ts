import { jsonSchema, tool, type ToolSet } from 'ai';
import { describe, expect, it, vi } from 'vitest';

import {
  CLIENT_TOOL_PREFIX,
  localName,
  MAX_CLIENT_TOOLS,
  publishedName,
  runClientTool,
  toClientToolDefinitions,
  type ClientToolCall,
} from '../client-tools';

const call = (over: Partial<ClientToolCall> = {}): ClientToolCall => ({
  id: 'call_1',
  name: 'browser_click',
  arguments: { element: 3 },
  generation_id: 'gen_1',
  ...over,
});

const clickSchema = {
  type: 'object' as const,
  properties: { element: { type: 'number' as const } },
  required: ['element'],
  additionalProperties: false,
};

const makeTools = (execute = vi.fn(async () => ({ ok: true }))): ToolSet => ({
  click: tool({
    description: 'Click an element from the latest snapshot.',
    inputSchema: jsonSchema<{ element: number }>(clickSchema),
    execute,
  }),
});

describe('toClientToolDefinitions', () => {
  it('publishes each tool as an OpenAI function with its own schema', () => {
    expect(toClientToolDefinitions(makeTools())).toEqual([
      {
        type: 'function',
        function: {
          name: 'browser_click',
          description: 'Click an element from the latest snapshot.',
          parameters: clickSchema,
        },
      },
    ]);
  });

  // A name colliding with one of the agent's own tools or a built-in is only
  // caught while the agent is built, as an error frame mid-turn.
  it('prefixes every name, so none can collide with a built-in', () => {
    const names = toClientToolDefinitions({
      ...makeTools(),
      // The riskiest possible local name.
      execute: tool({
        inputSchema: jsonSchema<object>({ type: 'object' }),
        execute: vi.fn(),
      }),
    }).map((t) => t.function.name);

    expect(names).toEqual(['browser_click', 'browser_execute']);
    expect(names.every((n) => n.startsWith(CLIENT_TOOL_PREFIX))).toBe(true);
  });

  it('gives a tool with no input an empty object schema, never undefined', () => {
    const [published] = toClientToolDefinitions({
      back: tool({
        inputSchema: jsonSchema<object>({ type: 'object' }),
        execute: vi.fn(),
      }),
    });
    expect(published!.function.parameters).toEqual({ type: 'object' });
  });

  it('stops at the backend cap rather than letting it refuse the turn', () => {
    const many: ToolSet = {};
    for (let i = 0; i < MAX_CLIENT_TOOLS + 5; i += 1) {
      many[`t${i}`] = tool({
        inputSchema: jsonSchema<object>({ type: 'object' }),
        execute: vi.fn(),
      });
    }
    expect(toClientToolDefinitions(many)).toHaveLength(MAX_CLIENT_TOOLS);
  });
});

describe('name mapping', () => {
  it('round-trips a local name', () => {
    expect(localName(publishedName('read_page'))).toBe('read_page');
  });

  it('does not claim a name that is not ours', () => {
    expect(localName('read_file')).toBeNull();
  });
});

describe('runClientTool', () => {
  it('runs the tool behind the published name with the call arguments', async () => {
    const execute = vi.fn(async () => ({ ok: true }));
    const tools = makeTools(execute);

    await expect(runClientTool(tools, call())).resolves.toEqual({ ok: true });
    expect(execute).toHaveBeenCalledWith(
      { element: 3 },
      expect.objectContaining({ toolCallId: 'call_1' }),
    );
  });

  // Reported as is_error by the caller: the agent is told, and the turn is not
  // left waiting for a result that is never coming.
  it('refuses a name it does not own', async () => {
    await expect(
      runClientTool(makeTools(), call({ name: 'read_file' })),
    ).rejects.toThrow('No tool named read_file runs here.');
  });

  it('refuses a prefixed name with no tool behind it', async () => {
    await expect(
      runClientTool(makeTools(), call({ name: 'browser_fly' })),
    ).rejects.toThrow('No tool named browser_fly runs here.');
  });

  it('passes the abort signal so Stop reaches a running tool', async () => {
    const execute = vi.fn(async () => ({ ok: true }));
    const controller = new AbortController();

    await runClientTool(makeTools(execute), call(), {
      abortSignal: controller.signal,
    });

    const context = (execute.mock.calls[0] as unknown[])[1];
    expect(context).toMatchObject({ abortSignal: controller.signal });
  });
});
