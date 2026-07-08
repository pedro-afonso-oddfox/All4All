import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic();

export async function POST(req: Request) {
  try {
    const { description } = (await req.json()) as { description?: string };
    if (!description?.trim()) {
      return Response.json({ error: 'Description required' }, { status: 400 });
    }

    const stream = client.messages.stream({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system:
        'You are a humanitarian coordination assistant. Extract structured fields from crisis help request descriptions. Always call the draft_help_request tool.',
      tools: [
        {
          name: 'draft_help_request',
          description: 'Create a structured help request from a natural language description',
          strict: true,
          input_schema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'Short, clear title (under 80 chars)' },
              description: { type: 'string', description: 'Detailed description of what is needed' },
              category: {
                type: 'string',
                enum: [
                  'MEDICAL', 'RESCUE', 'CONSTRUCTION', 'FIREFIGHTING', 'LOGISTICS',
                  'WATER_SANITATION', 'FOOD', 'SHELTER', 'POWER_ENERGY', 'COMMUNICATIONS',
                  'PSYCHOSOCIAL', 'OTHER',
                ],
              },
              urgency: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
              requiredSkills: {
                type: 'array',
                items: { type: 'string' },
                description: 'Required skills in snake_case (e.g. trauma_surgery, field_triage)',
              },
              location: { type: 'string', description: 'City, country, or region (if mentioned)' },
              quantityNeeded: {
                type: 'integer',
                minimum: 1,
                description: 'Number of people or units needed (default 1 if not specified)',
              },
            },
            required: ['title', 'description', 'category', 'urgency', 'requiredSkills', 'quantityNeeded'],
            additionalProperties: false,
          },
        },
      ],
      tool_choice: { type: 'tool', name: 'draft_help_request' },
      messages: [
        {
          role: 'user',
          content: `Convert this into a structured crisis help request: "${description.trim()}"`,
        },
      ],
    });

    const msg = await stream.finalMessage();
    const toolBlock = msg.content.find((b) => b.type === 'tool_use');
    if (!toolBlock || toolBlock.type !== 'tool_use') {
      return Response.json({ error: 'No structured output generated' }, { status: 500 });
    }

    return Response.json(toolBlock.input);
  } catch (err) {
    console.error('[ai/draft-request]', err);
    return Response.json({ error: 'AI draft failed' }, { status: 500 });
  }
}
