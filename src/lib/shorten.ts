const ENDPOINT = 'https://pg1x.link/api/link';

// Shipped inside the extension package, so this is not a secret.
const API_KEY = 'qNrHUnjVBYNwep5QizEzr2DULC4xJS9X';

export async function shortenUrl(url: string): Promise<string> {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-KEY': API_KEY },
    body: JSON.stringify({ url }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error((await response.text()) || `HTTP ${response.status}`);
  }

  const data = (await response.json()) as { short_url?: unknown };
  if (typeof data.short_url !== 'string') {
    throw new Error('The response has no short_url.');
  }
  return data.short_url;
}
