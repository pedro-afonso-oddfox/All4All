import Anthropic from '@anthropic-ai/sdk';
import { fallbackGeocode } from '@/lib/place-centroids';

export interface GeoEvent {
  id: string;
  headline: string;
  location: string | null;
  summary: string | null;
}

type CoordMap = Record<string, { lat: number; lng: number }>;

// Fill in every event the AI did not place with the offline country/region lookup,
// so the globe keeps its pins when the AI geocoder is down (no key, no credit, errors).
function withFallback(events: GeoEvent[], coords: CoordMap): CoordMap {
  const out: CoordMap = { ...coords };
  for (const e of events) {
    if (out[e.id]) continue;
    const at = fallbackGeocode(e);
    if (at) out[e.id] = at;
  }
  return out;
}

export async function POST(req: Request) {
  const { events } = (await req.json()) as { events?: GeoEvent[] };
  if (!events?.length) return Response.json({});

  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('AI geocode disabled — ANTHROPIC_API_KEY is not set; using offline fallback');
    return Response.json(withFallback(events, {}));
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
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 4096,
      tools: [
        {
          name: 'provide_coordinates',
          description:
            'Return approximate geographic center coordinates for each crisis event. ' +
            'When the location field is "unknown", infer the geographic area from the headline and summary. ' +
            'You MUST return exactly one result per input event — one entry for every index from 0 to N-1, ' +
            'with no omissions. Always give your best-guess coordinates, even for vague or uncertain locations.',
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
            `For each of the ${events.length} crisis events below (indices 0 to ${events.length - 1}), ` +
            'return the approximate geographic center coordinates. ' +
            'Use the provided location when available; otherwise infer the most likely region from the headline and summary. ' +
            `Your "results" array must contain exactly ${events.length} entries — one per index, no exceptions.\n\n` +
            lines.join('\n'),
        },
      ],
    });

    const msg = await stream.finalMessage();
    const toolBlock = msg.content.find((b) => b.type === 'tool_use');
    if (!toolBlock || toolBlock.type !== 'tool_use') return Response.json(withFallback(events, {}));

    const { results } = toolBlock.input as {
      results: Array<{ index: number; lat: number; lng: number }>;
    };

    if (results.length < events.length) {
      console.warn(`AI geocode returned ${results.length}/${events.length} results`);
    }

    // Map results back to event ids by index
    const coordMap: CoordMap = {};
    results.forEach((r) => {
      const ev = events[r.index];
      if (ev) coordMap[ev.id] = { lat: r.lat, lng: r.lng };
    });

    return Response.json(withFallback(events, coordMap));
  } catch (err) {
    console.error('AI geocode failed; using offline fallback:', err);
    return Response.json(withFallback(events, {}));
  }
}
