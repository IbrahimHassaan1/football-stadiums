import fetch from 'node-fetch';

/**
 * Simple wrapper around Azure Translator Text API.
 * Expects AZURE_TRANSLATOR_KEY environment variable.
 */
export async function translateText(text: string, toLocale: string): Promise<string> {
  const key = process.env.AZURE_TRANSLATOR_KEY;
  if (!key) throw new Error('AZURE_TRANSLATOR_KEY not set');

  const endpoint = `https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=${toLocale}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    body: JSON.stringify([{ Text: text }]),
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/json',
    },
  });
  if (!response.ok) {
    const msg = await response.text();
    throw new Error(`Translation failed: ${response.status} ${msg}`);
  }
  const data = await response.json();
  return data[0]?.translations[0]?.text ?? text;
}
