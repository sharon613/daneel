import { NextResponse } from 'next/server';
export const runtime = 'nodejs';
export const maxDuration = 30;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
export async function POST(req: Request) {
  try {
    const { prompt, size = '1024x1024', quality = 'standard' } = await req.json();
    if (!prompt) return NextResponse.json({ error: 'prompt required' }, { status: 400 });
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${OPENAI_API_KEY}` },
      body: JSON.stringify({ model: 'dall-e-3', prompt, n: 1, size, quality, response_format: 'url' }),
    });
    if (!response.ok) { const err = await response.text(); return NextResponse.json({ error: err }, { status: 500 }); }
    const data = await response.json();
    return NextResponse.json({ url: data.data?.[0]?.url });
  } catch (err) { return NextResponse.json({ error: String(err) }, { status: 500 }); }
}
