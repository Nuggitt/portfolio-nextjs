const MAX_EXTRA_MODELS = 5;

export function ollamaModel(value: string | undefined): string | undefined {
  const model = value?.trim();
  if (!model || model.length > 120 || !/^[a-z\d][a-z\d._-]*(?::[a-z\d][a-z\d._-]*)?$/i.test(model)
    || /(?:^|[.:_-])cloud(?:[.:_-]|$)/i.test(model)) return;
  return model;
}

export function* ollamaModels(defaultModel: string, extras: string | undefined): Generator<string> {
  yield defaultModel;
  if (!extras) return;
  const seen = new Set([defaultModel.toLowerCase()]);
  for (const tag of extras.split(",")) {
    const model = ollamaModel(tag);
    if (!model) continue;
    const key = model.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    yield model;
    if (seen.size > MAX_EXTRA_MODELS) return;
  }
}
