import {
  APICallError,
  RetryError,
  jsonSchema,
  tool,
  type ModelMessage,
  type ToolSet,
} from 'ai';
import { MockLanguageModelV4, simulateReadableStream } from 'ai/test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MODEL_RETRIES,
  orgBase,
  buildModel,
  describeError,
  listModels,
  pickModel,
  pruneOldSnapshots,
  runAgent,
  transformBody,
  wantsPicture,
  type AgentEvent,
} from '../agent';
import { INSTRUCTIONS, PAGE_MARK, PICTURE_NOTE } from '../prompt';

const USAGE = {
  inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 5, text: 5, reasoning: 0 },
};

const finish = (unified: 'stop' | 'tool-calls') => ({
  type: 'finish',
  finishReason: { unified, raw: unified },
  usage: USAGE,
});

const toolStep = (
  input: unknown = { element: 5 },
  toolName = 'click',
  said = '',
) => ({
  stream: simulateReadableStream({
    chunks: [
      { type: 'stream-start', warnings: [] },
      ...(said
        ? [
            { type: 'text-start', id: 't0' },
            { type: 'text-delta', id: 't0', delta: said },
            { type: 'text-end', id: 't0' },
          ]
        : []),
      // The provider spec streams tool input as JSON text.
      {
        type: 'tool-call',
        toolCallId: 'c1',
        toolName,
        input: typeof input === 'string' ? input : JSON.stringify(input),
      },
      finish('tool-calls'),
    ],
  }),
});

const textStep = (text = 'Done.') => ({
  stream: simulateReadableStream({
    chunks: [
      { type: 'stream-start', warnings: [] },
      { type: 'text-start', id: 't1' },
      { type: 'text-delta', id: 't1', delta: text },
      { type: 'text-end', id: 't1' },
      finish('stop'),
    ],
  }),
});

function mockModel(
  ...steps: Array<ReturnType<typeof toolStep> | ReturnType<typeof textStep>>
) {
  const queue = [...steps];
  return new MockLanguageModelV4({
    doStream: async () => (queue.shift() ?? textStep('')) as never,
  });
}

/** Like mockModel, then a call that streams nothing until it is aborted. */
function stallingModel(
  ...steps: Array<ReturnType<typeof toolStep> | ReturnType<typeof textStep>>
) {
  const queue = [...steps];
  return new MockLanguageModelV4({
    doStream: async ({ abortSignal }) =>
      (queue.shift() ?? {
        stream: new ReadableStream({
          start(controller) {
            controller.enqueue({ type: 'stream-start', warnings: [] });
            abortSignal?.addEventListener('abort', () =>
              controller.error(abortSignal.reason),
            );
          },
        }),
      }) as never,
  });
}

/** Like mockModel, recording what each call was asked. */
function recordingModel(
  prompts: unknown[][],
  ...steps: Array<ReturnType<typeof toolStep> | ReturnType<typeof textStep>>
) {
  const queue = [...steps];
  return new MockLanguageModelV4({
    doStream: async ({ prompt }) => {
      prompts.push(prompt as unknown[]);
      return (queue.shift() ?? textStep('')) as never;
    },
  });
}

const clickExecute = () =>
  vi.fn(async (_input: { element: number }) => 'Clicked.');

function clickTools(
  execute: ReturnType<typeof clickExecute> = clickExecute(),
): ToolSet {
  return {
    click: tool({
      description: 'click',
      inputSchema: jsonSchema<{ element: number }>({
        type: 'object',
        properties: { element: { type: 'integer' } },
        required: ['element'],
        additionalProperties: false,
      }),
      execute,
    }),
  };
}

const creds = {
  org: 'acme corp',
  username: 'jane',
  dmToken: 't',
};
const user = (content: string): ModelMessage => ({ role: 'user', content });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('request shaping', () => {
  it('builds the DM base path and encodes the platform', () => {
    expect(orgBase('https://asgi.example/', creds.org)).toBe(
      'https://asgi.example/api/ai-mentor/orgs/acme%20corp/v1',
    );
  });

  it('adds the user and allows several tool calls in a step', () => {
    expect(transformBody({ model: 'm', stream: true }, 'jane')).toEqual({
      model: 'm',
      stream: true,
      user: 'jane',
      parallel_tool_calls: true,
    });
  });

  it('picks the preferred model, else the first, else nothing', () => {
    // Models that read a picture and call tools come first; iblai-pro, the
    // router every platform lists, is the answer only when nothing else is.
    expect(
      pickModel(['openai/gpt-5', 'anthropic/claude-opus-5', 'iblai/iblai-pro']),
    ).toBe('anthropic/claude-opus-5');
    expect(
      pickModel([
        'openai/gpt-5',
        'anthropic/claude-sonnet-5',
        'anthropic/claude-opus-5',
      ]),
    ).toBe('anthropic/claude-sonnet-5');
    expect(pickModel(['iblai/iblai-pro', 'openai/gpt-5'])).toBe('openai/gpt-5');
    expect(pickModel(['bedrock/x', 'iblai/iblai-pro'])).toBe('iblai/iblai-pro');
    expect(pickModel(['bedrock/anthropic.claude-opus-5'])).toBe(
      'bedrock/anthropic.claude-opus-5',
    );
    expect(pickModel([])).toBe('');
  });

  // `/v1/models` says nothing about vision, so the provider decides.
  it('sends a picture only to providers whose models read one', () => {
    expect(wantsPicture('anthropic/claude-sonnet-5')).toBe(true);
    expect(wantsPicture('openai/gpt-5')).toBe(true);
    expect(wantsPicture('google/gemini-3')).toBe(true);
    expect(wantsPicture('iblai/iblai-pro')).toBe(false);
    expect(wantsPicture('bedrock/anthropic.claude-opus-5')).toBe(false);
    expect(wantsPicture('')).toBe(false);
  });
});

describe('pruneOldSnapshots', () => {
  const toolMessage = (
    id: string,
    output: unknown = { type: 'text', value: `page ${id}` },
  ): ModelMessage =>
    ({
      role: 'tool',
      content: [
        { type: 'tool-result', toolCallId: id, toolName: 'click', output },
      ],
    }) as ModelMessage;

  it('keeps the latest tool results and blanks the older text outputs', () => {
    const messages = [
      user('go'),
      toolMessage('1'),
      toolMessage('2', { type: 'json', value: { keep: true } }),
      toolMessage('3'),
      toolMessage('4'),
    ];
    const pruned = pruneOldSnapshots(messages, 2);
    const output = (index: number) =>
      (pruned[index] as { content: Array<{ output: { value: unknown } }> })
        .content[0].output.value;
    expect(output(1)).toBe('(earlier page state omitted)');
    expect(output(2)).toEqual({ keep: true });
    expect(output(3)).toBe('page 3');
    expect(output(4)).toBe('page 4');
    expect(pruned[0]).toBe(messages[0]);
    expect(messages[1]).toEqual(toolMessage('1'));
  });

  it('is a no-op within the keep window', () => {
    const messages = [user('go'), toolMessage('1')];
    expect(pruneOldSnapshots(messages)).toEqual(messages);
  });

  // A step of several actions returns a page per action in one tool message;
  // only the last is the page as it is now.
  it('keeps one page per step when the step took several actions', () => {
    const step: ModelMessage = {
      role: 'tool',
      content: ['a', 'b', 'c'].map((id) => ({
        type: 'tool-result',
        toolCallId: id,
        toolName: 'type',
        output: { type: 'text', value: `page ${id}` },
      })),
    };
    const [, pruned] = pruneOldSnapshots([user('go'), step]);
    const values = (
      pruned as { content: Array<{ output: { value: unknown } }> }
    ).content.map((part) => part.output.value);
    expect(values).toEqual([
      '(earlier page state omitted)',
      '(earlier page state omitted)',
      'page c',
    ]);
  });

  // One numbering per request: the page a user turn carried is stale as soon
  // as an action has produced a newer one, and only the latest result keeps its.
  it("blanks a user turn's page once an action followed it, and keeps one tool result", () => {
    const messages = [
      user(`go${PAGE_MARK}[1] button "Pay"`),
      toolMessage('1'),
      toolMessage('2'),
      user(`continue${PAGE_MARK}[1] button "Pay again"`),
    ];
    const pruned = pruneOldSnapshots(messages);
    expect(pruned[0]).toEqual(
      user(`go${PAGE_MARK}(earlier page state omitted)`),
    );
    const output = (index: number) =>
      (pruned[index] as { content: Array<{ output: { value: unknown } }> })
        .content[0].output.value;
    expect(output(1)).toBe('(earlier page state omitted)');
    expect(output(2)).toBe('page 2');
    // The newest turn's page is the current one until an action follows it.
    expect(pruned[3]).toBe(messages[3]);
    expect(messages[0]).toEqual(user(`go${PAGE_MARK}[1] button "Pay"`));
  });
});

describe('describeError', () => {
  it('keeps the status of API errors and the message of everything else', () => {
    const api = new APICallError({
      message: 'Insufficient credits.',
      url: 'u',
      requestBodyValues: {},
      statusCode: 402,
    });
    expect(describeError(api)).toEqual({
      type: 'error',
      message: 'Insufficient credits.',
      statusCode: 402,
    });
    expect(describeError(new Error('boom'))).toEqual({
      type: 'error',
      message: 'boom',
    });
    expect(describeError('text')).toEqual({ type: 'error', message: 'text' });
  });

  // An error page with no JSON body gives the SDK only the status text, which
  // is empty over HTTP/2 — the run said "Something went wrong:" and nothing.
  it('names the status when the error carries no words', () => {
    const blank = (statusCode?: number) =>
      new APICallError({
        message: '',
        url: 'u',
        requestBodyValues: {},
        statusCode,
      });
    expect(describeError(blank(503))).toEqual({
      type: 'error',
      message: 'HTTP 503',
      statusCode: 503,
    });
    expect(describeError(blank())).toMatchObject({
      type: 'error',
      message: 'AI_APICallError',
    });
  });

  it('describes a call the SDK gave up retrying by its last failure', () => {
    const retried = new RetryError({
      message: 'Failed after 2 attempts.',
      reason: 'errorNotRetryable',
      errors: [
        new Error('overloaded'),
        new APICallError({
          message: 'Insufficient credits.',
          url: 'u',
          requestBodyValues: {},
          statusCode: 402,
        }),
      ],
    });
    expect(describeError(retried)).toEqual({
      type: 'error',
      message: 'Insufficient credits.',
      statusCode: 402,
    });
  });
});

describe('listModels', () => {
  const models = (ids: unknown[]) =>
    new Response(
      JSON.stringify({ object: 'list', data: ids.map((id) => ({ id })) }),
      {
        status: 200,
        headers: { 'content-type': 'application/json' },
      },
    );
  const bases = ['https://base.manager.example', 'https://asgi.example'];

  it('calls the models endpoint on the member path with the token header', async () => {
    const fetchMock = vi.fn(async () => models(['openai/gpt-5', 7, undefined]));
    vi.stubGlobal('fetch', fetchMock);
    await expect(listModels(creds, bases)).resolves.toEqual(['openai/gpt-5']);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(
      'https://base.manager.example/api/ai-mentor/orgs/acme%20corp/v1/models?learner_id=jane',
    );
    expect(init.headers).toEqual({ Authorization: 'Token t' });
  });

  // The whole point of the candidate list: the platform serves this endpoint
  // from the DM base, not from the streaming host, and which one answers is not
  // knowable up front.
  it('moves on to the next host when one refuses', async () => {
    const fetchMock = vi.fn(async (url: string) =>
      new URL(url).origin === 'https://base.manager.example'
        ? new Response('', { status: 403 })
        : models(['anthropic/claude-opus-5']),
    );
    vi.stubGlobal('fetch', fetchMock);
    await expect(listModels(creds, bases)).resolves.toEqual([
      'anthropic/claude-opus-5',
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    // learner_id rides on every attempt; a non-admin member is 403'd without it.
    for (const [url] of fetchMock.mock.calls as unknown as [string][]) {
      expect(url).toContain('learner_id=jane');
    }
  });

  it('names every host and its reason when none answers', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (new URL(url).origin === 'https://base.manager.example')
          throw new TypeError('Failed to fetch');
        return new Response('', { status: 403 });
      }),
    );
    const failure = listModels(creds, bases);
    await expect(failure).rejects.toThrow(
      'https://base.manager.example → Failed to fetch',
    );
    await expect(failure).rejects.toThrow('https://asgi.example → HTTP 403');
  });

  // A bare status cannot tell the DM's own permission denial apart from an edge
  // proxy refusing the chrome-extension:// origin; the body can.
  it('surfaces the error code out of the OpenAI envelope', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: {
                message: 'You do not have permission to access this resource',
                code: 'cannot_access_resource',
              },
            }),
            { status: 403 },
          ),
      ),
    );
    await expect(listModels(creds, bases)).rejects.toThrow(
      'HTTP 403 cannot_access_resource',
    );
  });

  it('falls back to the envelope message when it carries no code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: { message: 'Nope.' } }), {
            status: 403,
          }),
      ),
    );
    await expect(listModels(creds, bases)).rejects.toThrow('HTTP 403 Nope.');
  });

  it('still reports the status when the body cannot be read', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 502,
        text: () => Promise.reject(new Error('stream closed')),
      })),
    );
    await expect(listModels(creds, bases)).rejects.toThrow('HTTP 502');
  });

  it('quotes the body when the refusal is not an OpenAI envelope', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () => new Response('<html>Forbidden</html>', { status: 403 }),
      ),
    );
    await expect(listModels(creds, bases)).rejects.toThrow(
      'HTTP 403 <html>Forbidden</html>',
    );
  });

  it('treats an authorised but empty list as no models, not a failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => models([])),
    );
    await expect(listModels(creds, bases)).resolves.toEqual([]);
  });

  it('skips a host that answers with an unparseable body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        new URL(url).origin === 'https://base.manager.example'
          ? new Response('not json', { status: 200 })
          : models(['openai/gpt-5']),
      ),
    );
    await expect(listModels(creds, bases)).resolves.toEqual(['openai/gpt-5']);
  });
});

describe('runAgent', () => {
  const collect = () => {
    const events: AgentEvent[] = [];
    return { events, onEvent: (event: AgentEvent) => events.push(event) };
  };

  it('executes a tool call, feeds the result back and ends on text', async () => {
    const execute = clickExecute();
    const { events, onEvent } = collect();
    const result = await runAgent({
      model: mockModel(toolStep(), textStep('Done.')),
      messages: [user('open billing')],
      tools: clickTools(execute),
      signal: new AbortController().signal,
      onEvent,
    });
    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0][0]).toEqual({ element: 5 });
    expect(events.map((event) => event.type)).toEqual([
      'tool-call',
      'tool-result',
      'text',
      'finish',
    ]);
    expect(events[0]).toMatchObject({
      toolName: 'click',
      input: { element: 5 },
    });
    expect(events[3]).toEqual({ type: 'finish', reason: 'stop' });
    expect(result.text).toBe('Done.');
    expect(result.steps).toBe(2);
    expect(result.stoppedBy).toBeNull();
    expect(result.messages[0]).toEqual(user('open billing'));
    expect(result.messages.slice(1).map((message) => message.role)).toEqual([
      'assistant',
      'tool',
      'assistant',
    ]);
  });

  it('has no step cap: a run goes on until the model answers', async () => {
    const execute = clickExecute();
    const result = await runAgent({
      model: mockModel(
        ...Array.from({ length: 45 }, () => toolStep()),
        textStep('Done.'),
      ),
      messages: [user('loop')],
      tools: clickTools(execute),
      signal: new AbortController().signal,
      onEvent: () => undefined,
    });
    expect(execute).toHaveBeenCalledTimes(45);
    expect(result.steps).toBe(46);
    expect(result.text).toBe('Done.');
    expect(result.stoppedBy).toBeNull();
  });

  it('ends at the time limit, saying so, and keeps the steps it finished', async () => {
    const { events, onEvent } = collect();
    const result = await runAgent({
      model: stallingModel(toolStep()),
      messages: [user('loop')],
      tools: clickTools(),
      signal: new AbortController().signal,
      onEvent,
      // Roomy on purpose. The limit is one `AbortSignal.timeout` over the
      // WHOLE run, so it has to outlast the first step on a machine running
      // the rest of the suite beside this one — at 50ms a starved worker got
      // the abort mid-step and recorded no steps at all. The run still ends
      // the moment the deadline passes, so this costs about a second.
      timeLimitMs: 1_000,
    });
    expect(result.stoppedBy).toBe('time');
    expect(events[events.length - 1]).toEqual({ type: 'abort' });
    expect(events.filter((event) => event.type === 'error')).toEqual([]);
    expect(result.steps).toBe(1);
    expect(result.messages.slice(1).map((message) => message.role)).toEqual([
      'assistant',
      'tool',
    ]);
  });

  it('says nothing about time when the user stopped the run', async () => {
    const controller = new AbortController();
    const { events, onEvent } = collect();
    const running = runAgent({
      model: stallingModel(),
      messages: [user('x')],
      tools: clickTools(),
      signal: controller.signal,
      onEvent,
    });
    setTimeout(() => controller.abort(), 20);
    const result = await running;
    expect(events).toContainEqual({ type: 'abort' });
    expect(result.stoppedBy).toBeNull();
  });

  it('does nothing on an already aborted signal', async () => {
    const execute = clickExecute();
    const controller = new AbortController();
    controller.abort();
    const { events, onEvent } = collect();
    await runAgent({
      model: mockModel(toolStep(), textStep()),
      messages: [user('x')],
      tools: clickTools(execute),
      signal: controller.signal,
      onEvent,
    }).catch(() => null);
    expect(execute).not.toHaveBeenCalled();
    expect(events.some((event) => event.type === 'text')).toBe(false);
  });

  // The SDK carries on after a tool fails — the failure goes back to the model
  // as that call's result — so the run must not be torn down over it.
  it('keeps going after a tool that throws, reporting it as a failed call', async () => {
    const { events, onEvent } = collect();
    const result = await runAgent({
      model: mockModel(toolStep(), textStep()),
      messages: [user('x')],
      tools: clickTools(
        vi.fn(async (_input: { element: number }) => {
          throw new Error('tab closed');
        }),
      ),
      signal: new AbortController().signal,
      onEvent,
    });
    expect(events).toContainEqual({ type: 'tool-error', toolName: 'click' });
    expect(events.filter((event) => event.type === 'error')).toEqual([]);
    expect(result.text).toBe('Done.');
  });

  it('keeps going after a call it does not know and cannot fix', async () => {
    const execute = clickExecute();
    const { events, onEvent } = collect();
    const result = await runAgent({
      // The second answer is the fix it is asked for: words, no call.
      model: mockModel(
        toolStep({ element: 5 }, 'tap'),
        textStep('No tool for that.'),
        textStep(),
      ),
      messages: [user('x')],
      tools: clickTools(execute),
      signal: new AbortController().signal,
      onEvent,
    });
    expect(events).toContainEqual({ type: 'tool-error', toolName: 'tap' });
    expect(events.filter((event) => event.type === 'error')).toEqual([]);
    expect(execute).not.toHaveBeenCalled();
    expect(result.text).toBe('Done.');
  });

  it('fixes a call to a tool it does not have within the same step', async () => {
    const execute = clickExecute();
    const { events, onEvent } = collect();
    const result = await runAgent({
      model: mockModel(
        toolStep({ element: 5 }, 'tap'),
        toolStep({ element: 5 }),
        textStep('Done.'),
      ),
      messages: [user('x')],
      tools: clickTools(execute),
      signal: new AbortController().signal,
      onEvent,
    });
    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0][0]).toEqual({ element: 5 });
    expect(events.map((event) => event.type)).toEqual([
      'tool-call',
      'tool-result',
      'text',
      'finish',
    ]);
    expect(events[0]).toMatchObject({ toolName: 'click' });
    expect(result.steps).toBe(2);
    expect(result.text).toBe('Done.');
  });

  it('fixes a call whose input is not JSON', async () => {
    const execute = clickExecute();
    const result = await runAgent({
      model: mockModel(
        toolStep('{"element": 5'),
        toolStep({ element: 5 }),
        textStep('Done.'),
      ),
      messages: [user('x')],
      tools: clickTools(execute),
      signal: new AbortController().signal,
      onEvent: () => undefined,
    });
    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0][0]).toEqual({ element: 5 });
    expect(result.text).toBe('Done.');
  });

  it('shows the fix the failed call and its error, asking for a tool and running none', async () => {
    const asked: Array<{
      prompt: Array<{ role: string; content: unknown }>;
      toolChoice?: unknown;
      tools?: Array<{ name: string }>;
    }> = [];
    const queue = [
      toolStep({ element: 5 }, 'tap'),
      toolStep({ element: 5 }),
      textStep(),
    ];
    const execute = clickExecute();
    await runAgent({
      model: new MockLanguageModelV4({
        doStream: async (call) => {
          asked.push(call as never);
          return queue.shift() as never;
        },
      }),
      messages: [user('x')],
      tools: clickTools(execute),
      signal: new AbortController().signal,
      onEvent: () => undefined,
    });
    const fix = asked[1];
    expect(fix.toolChoice).toEqual({ type: 'required' });
    expect(fix.tools?.map((offered) => offered.name)).toEqual(['click']);
    const [call, answer] = fix.prompt.slice(-2);
    expect(call).toMatchObject({
      role: 'assistant',
      content: [{ type: 'tool-call', toolName: 'tap', input: { element: 5 } }],
    });
    expect(answer.role).toBe('tool');
    expect(JSON.stringify(answer.content)).toContain(
      "Model tried to call unavailable tool 'tap'",
    );
    // Only the step ran the click; the fix itself ran nothing.
    expect(execute).toHaveBeenCalledTimes(1);
  });

  // The agent says nothing while it works: words said before an action are
  // dropped, and only the step that takes no action is the reply.
  it('drops words said before an action, and keeps only the last step as the reply', async () => {
    const { events, onEvent } = collect();
    const result = await runAgent({
      model: mockModel(
        toolStep({ element: 5 }, 'click', 'Opening billing.'),
        textStep('Done.'),
      ),
      messages: [user('open billing')],
      tools: clickTools(),
      signal: new AbortController().signal,
      onEvent,
    });
    expect(events.map((event) => event.type)).toEqual([
      'tool-call',
      'tool-result',
      'text',
      'finish',
    ]);
    expect(events[2]).toEqual({ type: 'text', text: 'Done.' });
    expect(result.text).toBe('Done.');
  });

  it('holds the reply until its step ends and sends it in one piece', async () => {
    const { events, onEvent } = collect();
    const result = await runAgent({
      model: mockModel({
        stream: simulateReadableStream({
          chunks: [
            { type: 'stream-start', warnings: [] },
            { type: 'text-start', id: 't1' },
            { type: 'text-delta', id: 't1', delta: 'All ' },
            { type: 'text-delta', id: 't1', delta: 'done.' },
            { type: 'text-end', id: 't1' },
            finish('stop'),
          ],
        }),
      }),
      messages: [user('x')],
      tools: clickTools(),
      signal: new AbortController().signal,
      onEvent,
    });
    expect(events.map((event) => event.type)).toEqual(['text', 'finish']);
    expect(events[0]).toEqual({ type: 'text', text: 'All done.' });
    expect(result.text).toBe('All done.');
  });

  // A form is filled in one step: the SDK runs the calls together, the tools
  // queue them, and each result goes back with the step.
  it('runs a step of several actions in order and feeds every result back', async () => {
    const order: number[] = [];
    const execute = vi.fn(async ({ element }: { element: number }) => {
      order.push(element);
      return `Typed ${element}.`;
    });
    const { events, onEvent } = collect();
    const result = await runAgent({
      model: mockModel(
        {
          stream: simulateReadableStream({
            chunks: [
              { type: 'stream-start', warnings: [] },
              {
                type: 'tool-call',
                toolCallId: 'c1',
                toolName: 'click',
                input: JSON.stringify({ element: 1 }),
              },
              {
                type: 'tool-call',
                toolCallId: 'c2',
                toolName: 'click',
                input: JSON.stringify({ element: 2 }),
              },
              finish('tool-calls'),
            ],
          }),
        },
        textStep('Done.'),
      ),
      messages: [user('fill the form')],
      tools: clickTools(execute),
      signal: new AbortController().signal,
      onEvent,
    });
    expect(order).toEqual([1, 2]);
    expect(events.filter((event) => event.type === 'tool-result')).toHaveLength(
      2,
    );
    const step = result.messages.find((message) => message.role === 'tool');
    expect(step?.content).toHaveLength(2);
    expect(result.steps).toBe(2);
  });

  it('writes where each step spent its time to the worker console', async () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    try {
      await runAgent({
        model: mockModel(toolStep(), textStep()),
        messages: [user('x')],
        tools: clickTools(),
        signal: new AbortController().signal,
        onEvent: () => undefined,
      });
      expect(debug).toHaveBeenCalledTimes(2);
      expect(debug.mock.calls[0][0]).toMatch(
        /^\[ibl\.ai\] step 1: model \d+\.\ds, actions \d+\.\ds$/,
      );
    } finally {
      debug.mockRestore();
    }
  });

  it('sends the latest picture on a trailing user message, and never keeps it', async () => {
    const prompts: unknown[][] = [];
    const result = await runAgent({
      model: recordingModel(prompts, toolStep(), textStep()),
      messages: [user('open billing')],
      tools: clickTools(),
      signal: new AbortController().signal,
      onEvent: () => undefined,
      picture: () => ({ dataUrl: 'data:image/jpeg;base64,/9j/AAA=', scale: 1 }),
    });
    expect(prompts).toHaveLength(2);
    for (const prompt of prompts) {
      const last = prompt[prompt.length - 1] as { role: string };
      expect(last.role).toBe('user');
      expect(JSON.stringify(last)).toContain('image/jpeg');
      expect(JSON.stringify(last)).toContain(PICTURE_NOTE);
    }
    expect(JSON.stringify(result.messages)).not.toContain('image/jpeg');
    expect(result.messages.filter((m) => m.role === 'user')).toHaveLength(1);
  });

  it('sends the reason when there is no picture, and nothing extra when none is expected', async () => {
    const withNote: unknown[][] = [];
    await runAgent({
      model: recordingModel(withNote, textStep()),
      messages: [user('x')],
      tools: clickTools(),
      signal: new AbortController().signal,
      onEvent: () => undefined,
      picture: () => ({ note: '(no picture: the tab is not in front)' }),
    });
    const last = withNote[0][withNote[0].length - 1] as { role: string };
    expect(last.role).toBe('user');
    expect(JSON.stringify(last)).toContain(
      '(no picture: the tab is not in front)',
    );
    expect(JSON.stringify(last)).not.toContain('image/jpeg');

    const without: unknown[][] = [];
    await runAgent({
      model: recordingModel(without, textStep()),
      messages: [user('x')],
      tools: clickTools(),
      signal: new AbortController().signal,
      onEvent: () => undefined,
    });
    expect(
      without[0].filter((m) => (m as { role: string }).role === 'user'),
    ).toHaveLength(1);
  });
});

describe('buildModel against the DM shim', () => {
  const sse = (frames: string[]) =>
    frames.map((frame) => `${frame}\n\n`).join('');
  const chunk = (
    delta: Record<string, unknown>,
    finish_reason: string | null = null,
  ) =>
    `data: ${JSON.stringify({ id: 'x', object: 'chat.completion.chunk', created: 1, model: 'openai/gpt-5', choices: [{ index: 0, delta, finish_reason }] })}`;

  const respond = (body: string, status = 200, type = 'text/event-stream') =>
    new Response(body, { status, headers: { 'content-type': type } });

  const errorFrame = `data: ${JSON.stringify({ error: { message: 'provider boom', type: 'server_error', status_code: 502 } })}`;
  const answer = () =>
    respond(
      sse([chunk({ content: 'Done.' }), chunk({}, 'stop'), 'data: [DONE]']),
    );

  const run = (onEvent: (event: AgentEvent) => void = () => undefined) =>
    runAgent({
      model: buildModel({
        ...creds,
        base: 'https://asgi.example',
        model: 'openai/gpt-5',
      }),
      messages: [user('hello')],
      tools: {},
      signal: new AbortController().signal,
      onEvent,
    });

  /** Runs `start` with the SDK's retry waits (2 s, then doubling) on fake time. */
  async function withoutWaiting<T>(start: () => Promise<T>): Promise<T> {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const running = start();
      let settled = false;
      running.then(
        () => (settled = true),
        () => (settled = true),
      );
      while (!settled) await vi.advanceTimersByTimeAsync(1_000);
      return await running;
    } finally {
      vi.useRealTimers();
    }
  }

  it('sends a call again when the DM streams an error after its 200', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        respond(
          sse([chunk({ role: 'assistant' }), errorFrame, 'data: [DONE]']),
        ),
      )
      .mockResolvedValueOnce(answer());
    vi.stubGlobal('fetch', fetchMock);
    const events: AgentEvent[] = [];
    const result = await withoutWaiting(() =>
      run((event) => events.push(event)),
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.text).toBe('Done.');
    expect(events.filter((event) => event.type === 'error')).toEqual([]);
  });

  it('sends a call again when the connection fails, before or during the answer', async () => {
    const dropped = new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(
            new TextEncoder().encode(sse([chunk({ role: 'assistant' })])),
          );
          controller.error(new TypeError('network error'));
        },
      }),
      { status: 200, headers: { 'content-type': 'text/event-stream' } },
    );
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(dropped)
      .mockResolvedValueOnce(answer());
    vi.stubGlobal('fetch', fetchMock);
    const events: AgentEvent[] = [];
    const result = await withoutWaiting(() =>
      run((event) => events.push(event)),
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result.text).toBe('Done.');
    expect(events.filter((event) => event.type === 'error')).toEqual([]);
  });

  it('sends the member request the shim expects and streams the answer', async () => {
    const fetchMock = vi.fn(async () =>
      respond(
        sse([
          chunk({ role: 'assistant' }),
          ': keepalive',
          chunk({ content: 'Done.' }),
          chunk({}, 'stop'),
          `data: ${JSON.stringify({ id: 'x', object: 'chat.completion.chunk', created: 1, model: 'openai/gpt-5', choices: [], usage: { prompt_tokens: 10, completion_tokens: 2, total_tokens: 12 } })}`,
          'data: [DONE]',
        ]),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const events: AgentEvent[] = [];
    const result = await runAgent({
      model: buildModel({
        ...creds,
        base: 'https://asgi.example',
        model: 'openai/gpt-5',
      }),
      messages: [user('hello')],
      tools: {},
      signal: new AbortController().signal,
      onEvent: (event) => events.push(event),
    });
    expect(result.text).toBe('Done.');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(
      'https://asgi.example/api/ai-mentor/orgs/acme%20corp/v1/chat/completions?learner_id=jane',
    );
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('authorization')).toBe('Token t');
    const body = JSON.parse(String(init.body)) as Record<string, unknown> & {
      messages: Array<{ role: string; content: string }>;
    };
    expect(body).toMatchObject({
      model: 'openai/gpt-5',
      stream: true,
      stream_options: { include_usage: true },
      user: 'jane',
      parallel_tool_calls: true,
    });
    expect(body.messages[0]).toEqual({ role: 'system', content: INSTRUCTIONS });
    expect(body.messages[1]).toEqual({ role: 'user', content: 'hello' });
    expect(events.filter((event) => event.type === 'error')).toEqual([]);
  });

  it('tells the model about the position tools only when they are offered', async () => {
    const prompts: unknown[][] = [];
    const call = (positions?: boolean) =>
      runAgent({
        model: recordingModel(prompts, textStep()),
        messages: [user('x')],
        tools: {},
        signal: new AbortController().signal,
        onEvent: () => undefined,
        positions,
      });
    await call(true);
    await call();
    const systems = prompts.map(
      (prompt) => prompt[0] as { role: string; content: string },
    );
    expect(systems.map((system) => system.role)).toEqual(['system', 'system']);
    expect(systems[0].content).toContain('click_at and type_at');
    expect(systems[1].content).not.toContain('click_at');
  });

  // The user's language reaches the model as part of the system message and
  // nowhere else — no body field, no header.
  it('names the user language in the system message when it has one', async () => {
    const fetchMock = vi.fn(async () =>
      respond(sse([chunk({ content: 'Fini.' }), chunk({}, 'stop')])),
    );
    vi.stubGlobal('fetch', fetchMock);
    await runAgent({
      model: buildModel({
        ...creds,
        base: 'https://asgi.example',
        model: 'openai/gpt-5',
      }),
      messages: [user('bonjour')],
      tools: {},
      signal: new AbortController().signal,
      onEvent: () => {},
      language: 'fr-FR',
    });
    const [, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    const body = JSON.parse(String(init.body)) as {
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.messages[0].role).toBe('system');
    expect(body.messages[0].content).toContain('French');
    expect(body.messages[0].content).toContain('fr-FR');
  });

  it('surfaces the pre-stream 402 with its status, without trying again', async () => {
    const fetchMock = vi.fn(async () =>
      respond(
        JSON.stringify({
          error: {
            message: 'Insufficient credits.',
            type: 'insufficient_quota',
            code: 'payment_required',
          },
        }),
        402,
        'application/json',
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const events: AgentEvent[] = [];
    await run((event) => events.push(event)).catch(() => null);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'error', statusCode: 402 }),
    );
  });

  it('surfaces a mid-stream error frame once every further try fails too', async () => {
    const fetchMock = vi.fn(async () =>
      respond(sse([chunk({ role: 'assistant' }), errorFrame, 'data: [DONE]'])),
    );
    vi.stubGlobal('fetch', fetchMock);
    const events: AgentEvent[] = [];
    await withoutWaiting(() =>
      run((event) => events.push(event)).catch(() => null),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1 + MODEL_RETRIES);
    expect(events.filter((event) => event.type === 'error')).toEqual([
      { type: 'error', message: 'provider boom' },
    ]);
  });

  // Nothing of a step is shown before it ends, so a failure after some words
  // is tried again too, and the failed attempt's words never reach the chat.
  it('sends a call again when the DM fails after some words, which stay unseen', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        respond(
          sse([
            chunk({ role: 'assistant' }),
            chunk({ content: 'Half ' }),
            errorFrame,
            'data: [DONE]',
          ]),
        ),
      )
      .mockResolvedValueOnce(answer());
    vi.stubGlobal('fetch', fetchMock);
    const events: AgentEvent[] = [];
    const result = await withoutWaiting(() =>
      run((event) => events.push(event)),
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.text).toBe('Done.');
    expect(events.filter((event) => event.type === 'text')).toEqual([
      { type: 'text', text: 'Done.' },
    ]);
    expect(events.filter((event) => event.type === 'error')).toEqual([]);
  });

  // The edge's own error page: no JSON, no status text over HTTP/2. Tried
  // again like any 5xx, and named by its status when it keeps failing.
  it('tries an error page again and then names its status', async () => {
    const fetchMock = vi.fn(async () =>
      respond('<html>Service Unavailable</html>', 503, 'text/html'),
    );
    vi.stubGlobal('fetch', fetchMock);
    const events: AgentEvent[] = [];
    await withoutWaiting(() =>
      run((event) => events.push(event)).catch(() => null),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1 + MODEL_RETRIES);
    expect(events.filter((event) => event.type === 'error')).toEqual([
      { type: 'error', message: 'HTTP 503', statusCode: 503 },
    ]);
  });
});
