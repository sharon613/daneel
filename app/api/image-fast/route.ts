import { NextResponse } from 'next/server';
export const runtime = 'nodejs';
export const maxDuration = 30;
const FAL_KEY = process.env.FAL_KEY || '';
export async function POST(req: Request) {
  try {
    const { prompt, size = 'landscape_16_9', steps = 4 } = await req.json();
    if (!prompt) return NextResponse.json({ error: 'prompt required' }, { status: 400 });
    const response = await fetch('https://fal.run/fal-ai/flux/schnell', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Key ${FAL_KEY}` },
      body: JSON.stringify({ prompt, image_size: size, num_inference_steps: steps, num_images: 1 }),
    });
    if (!response.ok) { const err = await response.text(); return NextResponse.json({ error: err }, { status: 500 }); }
    const data = await response.json();
    return NextResponse.json({ url: data.images?.[0]?.url });
  } catch (err) { return NextResponse.json({ error: String(err) }, { status: 500 }); }
}
