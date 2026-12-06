import { ProviderError, untilAbort } from "./http.ts";
import type { Provider, ProviderId, ProviderInput } from "./types.ts";

const LOCAL_COOLDOWN_MS = 30_000;

interface Cooldown {
  retryAt: number;
  probing: boolean;
}

export class FallbackService {
  private readonly providers: Provider[];
  private readonly cooldowns = new Map<ProviderId, Cooldown>();

  constructor(providers: Provider[]) {
    this.providers = providers;
  }

  async *generate(
    input: ProviderInput,
    signal: AbortSignal,
    { preferred, onModel }: { preferred?: Provider; onModel?: (provider: Provider) => void } = {},
  ): AsyncGenerator<string> {
    for (let index = preferred ? -1 : 0; index < this.providers.length; index++) {
      const provider = index < 0 ? preferred! : this.providers[index];
      if (index >= 0 && provider.id === preferred?.id) continue;
      signal.throwIfAborted();
      const cooldown = this.cooldowns.get(provider.id);
      if (cooldown && (cooldown.retryAt > Date.now() || cooldown.probing)) continue;
      if (cooldown && provider.id === "ollama") cooldown.probing = true;

      const controller = new AbortController();
      const attemptSignal = AbortSignal.any([signal, controller.signal]);
      const timer = setTimeout(() => {
        controller.abort(new ProviderError("Provider first text timed out"));
      }, provider.firstTextMs);
      let iterator: AsyncIterator<string> | undefined;
      let finished = false;
      let visible = false;
      try {
        iterator = provider.generate(input, attemptSignal)[Symbol.asyncIterator]();
        for (;;) {
          attemptSignal.throwIfAborted();
          const next = await untilAbort(iterator.next(), attemptSignal);
          attemptSignal.throwIfAborted();
          if (next.done) {
            finished = true;
            if (!visible) throw new ProviderError("Provider produced no text");
            // An earlier concurrent success must not erase a newer failure's cooldown.
            if (cooldown && this.cooldowns.get(provider.id) === cooldown) this.cooldowns.delete(provider.id);
            return;
          }
          if (!next.value) continue;
          if (!visible) {
            if (!next.value.trim()) continue;
            visible = true;
            clearTimeout(timer);
            onModel?.(provider);
          }
          yield next.value;
        }
      } catch (error) {
        signal.throwIfAborted();
        const now = Date.now();
        const retryAt = Math.max(
          provider.id === "ollama" ? now + LOCAL_COOLDOWN_MS : 0,
          error instanceof ProviderError ? error.retryAt : 0,
        );
        if (retryAt > now && retryAt >= (this.cooldowns.get(provider.id)?.retryAt ?? 0)) {
          this.cooldowns.set(provider.id, { retryAt, probing: false });
        }
        if (visible) throw new ProviderError("Provider stream interrupted");
      } finally {
        clearTimeout(timer);
        controller.abort();
        if (cooldown) cooldown.probing = false;
        if (iterator && !finished) {
          // Do not wait on return() queued behind a stalled next(). Abort the transport first.
          const pending = iterator;
          void Promise.resolve().then(() => pending.return?.()).catch(() => {});
        }
      }
    }
    signal.throwIfAborted();
    throw new ProviderError("No chat provider is available");
  }
}
