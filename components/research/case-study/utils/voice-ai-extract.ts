export async function requestVoiceExtraction(params: {
  audioBlob: Blob | null;
  transcribedText: string;
}): Promise<Record<string, unknown> | null> {
  const { audioBlob, transcribedText } = params;
  const formData = new FormData();
  if (audioBlob) {
    formData.append('audio', audioBlob, 'voice-note');
  }
  if (transcribedText.trim()) {
    formData.append('transcribedText', transcribedText.trim());
  }

  const response = await fetch('/api/research/voice-extract', {
    method: 'POST',
    body: formData,
  });

  const contentType = response.headers.get('content-type') || '';
  const result = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok || !result?.success) {
    throw new Error(result?.error || 'تعذر استخراج البيانات من الصوت');
  }

  return (result.extractedData as Record<string, unknown>) || null;
}
