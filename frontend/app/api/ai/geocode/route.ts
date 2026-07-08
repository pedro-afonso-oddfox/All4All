import Anthropic from '@anthropic-ai/sdk';

export interface GeoEvent {
  id: string;
  headline: string;
  location: string | null;
  summary: string | null;
}

export async function POST(req: Request) {
  const { events } = (await req.json()) as { events?: GeoEvent[] };
  if (!events?.length) return Response.json({});

  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('AI geocode disabled — ANTHROPIC_API_KEY is not set');
    return Response.json({});
  }

  // Build a numbered list for Claude — include location when known, otherwise
  // rely on headline + summary so Claude can infer where the crisis is happening.
  const lines = events.map((e, i) => {
    const loc = e.location ? `Location: ${e.location}` : 'Location: unknown';
    const sum = e.summary ? `\n   Summary: ${e.summary.slice(0, 120)}` : '';
    return `${i}. [${loc}] ${e.headline}${sum}`;
  });

  try {
    const client = new Anthropic();
    const stream = client.messages.stream({
      model: 'claude-opus-4-8',
      max_tokens: 1024,
      tools: [
        {
          name: 'provide_coordinates',
          description:
            'Return approximate geographic center coordinates for each crisis event. ' +
            'When the location field is "unknown", infer the geographic area from the headline and summary.',
          input_schema: {
            type: 'object' as const,
            properties: {
              results: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    index: { type: 'integer', description: 'Zero-based index from the input list' },
                    lat:   { type: 'number' },
                    lng:   { type: 'number' },
                  },
                  required: ['index', 'lat', 'lng'],
                  additionalProperties: false,
                },
              },
            },
            required: ['results'],
            additionalProperties: false,
          },
        },
      ],
      tool_choice: { type: 'tool', name: 'provide_coordinates' },
      messages: [
        {
          role: 'user',
          content:
            'For each crisis event below, return the approximate geographic center coordinates. ' +
            'Use the provided location when available; otherwise infer the most likely region from the headline and summary.\n\n' +
            lines.join('\n'),
        },
      ],
    });

    const msg = await stream.finalMessage();
    const toolBlock = msg.content.find((b) => b.type === 'tool_use');
    if (!toolBlock || toolBlock.type !== 'tool_use') return Response.json({});

    const { results } = toolBlock.input as {
      results: Array<{ index: number; lat: number; lng: number }>;
    };

    // Map results back to event ids by index
    const coordMap: Record<string, { lat: number; lng: number }> = {};
    results.forEach((r) => {
      const ev = events[r.index];
      if (ev) coordMap[ev.id] = { lat: r.lat, lng: r.lng };
    });

    return Response.json(coordMap);
  } catch (err) {
    console.error('AI geocode failed:', err);
    return Response.json({});
  }
}
