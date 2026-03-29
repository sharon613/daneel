// Push a spatial element to all connected browser sessions
export async function pushSpatial(element: {
  type: 'spatial-add' | 'spatial-clear' | 'spatial-pulse' | 'spatial-theme';
  [key: string]: unknown;
}): Promise<void> {
  try {
    await fetch('http://localhost:3051/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(element),
    });
  } catch (e) {
    console.warn('[spatial-push] WS server not available:', e);
  }
}
