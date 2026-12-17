export type ImageEngineMode = 'auto' | 'google' | 'kaggle' | 'local';

export async function refinePromptWithGoogle(
  apiKey: string,
  rawPrompt: string
): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Enhance this Stable Diffusion / Imagen prompt with cinematic lighting, camera lens, material texture, and composition details. Keep it under 45 words and return ONLY the refined prompt:\n\n${rawPrompt}`,
            },
          ],
        },
      ],
      generationConfig: { temperature: 0.6, maxOutputTokens: 120 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Google Gemini prompt refiner error (${res.status})`);
  }
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || rawPrompt;
}

export async function generateImagesWithGoogle(
  apiKey: string,
  prompt: string,
  batchSize = 1,
  referenceImageB64?: string | null
): Promise<string[]> {
  const key = apiKey.trim();

  // If a character reference image is provided, try Gemini multimodal image generation first
  if (referenceImageB64) {
    const rawB64 = referenceImageB64.split(',').pop() || '';
    const mimeMatch = referenceImageB64.match(/^data:(image\/[a-zA-Z+]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';

    const gemUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${encodeURIComponent(
      key
    )}`;
    const gemRes = await fetch(gemUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { mimeType, data: rawB64 } },
              {
                text: `Preserve the exact character identity and facial features from this reference image. Generate a new scene: ${prompt}`,
              },
            ],
          },
        ],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
      }),
    });

    if (gemRes.ok) {
      const gJson = await gemRes.json();
      const parts = gJson?.candidates?.[0]?.content?.parts || [];
      const imgs = parts
        .filter((p: any) => p.inlineData?.data)
        .map(
          (p: any) =>
            `data:${p.inlineData.mimeType || 'image/png'};base64,${p.inlineData.data}`
        );
      if (imgs.length > 0) return imgs;
    }
  }

  // Standard Imagen 3 prediction endpoint
  const imagenUrl = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(
    key
  )}`;
  const res = await fetch(imagenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: { sampleCount: Math.min(4, Math.max(1, batchSize)) },
    }),
  });

  if (res.ok) {
    const data = await res.json();
    const preds = data?.predictions || [];
    const urls = preds
      .filter((p: any) => p.bytesBase64Encoded)
      .map(
        (p: any) =>
          `data:${p.mimeType || 'image/png'};base64,${p.bytesBase64Encoded}`
      );
    if (urls.length > 0) return urls;
  }

  // Fallback to Gemini image generation model if Imagen 3 isn't enabled on key
  const gemFallbackUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${encodeURIComponent(
    key
  )}`;
  const fbRes = await fetch(gemFallbackUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
    }),
  });

  if (!fbRes.ok) {
    const errTxt = await fbRes.text();
    throw new Error(`Google AI Image error (${fbRes.status}): ${errTxt.slice(0, 140)}`);
  }

  const fbJson = await fbRes.json();
  const fbParts = fbJson?.candidates?.[0]?.content?.parts || [];
  const fbImgs = fbParts
    .filter((p: any) => p.inlineData?.data)
    .map(
      (p: any) =>
        `data:${p.inlineData.mimeType || 'image/png'};base64,${p.inlineData.data}`
    );

  if (fbImgs.length === 0) {
    throw new Error('Google AI did not return an image payload.');
  }
  return fbImgs;
}
