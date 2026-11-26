/**
 * مدير تدوير المفاتيح الذكي لـ XERIF-AI AGENT
 * يوزع الطلبات بنظام Round-Robin مع عزل مؤقت (Circuit Breaker) لأي مفتاح يتعرض لـ 429 Rate Limit
 */
export class KeyPool {
  constructor(name, keys = [], cooldownMs = 60_000) {
    this.name = name;
    this.keys = keys.map((key, index) => ({
      id: `${name}_KEY_${index + 1}`,
      value: key,
      cooldownUntil: 0,
      usageCount: 0,
      errorCount: 0,
    }));
    this.pointer = 0;
    this.cooldownMs = cooldownMs;
  }

  hasKeys() {
    return this.keys.length > 0;
  }

  getStats() {
    const now = Date.now();
    return {
      provider: this.name,
      totalKeys: this.keys.length,
      availableKeys: this.keys.filter((k) => k.cooldownUntil <= now).length,
      details: this.keys.map((k) => ({
        id: k.id,
        status: k.cooldownUntil <= now ? 'READY' : `COOLDOWN (${Math.ceil((k.cooldownUntil - now) / 1000)}s)`,
        usageCount: k.usageCount,
        errorCount: k.errorCount,
      })),
    };
  }

  getNextKey() {
    if (!this.hasKeys()) {
      return null;
    }

    const now = Date.now();
    const total = this.keys.length;

    for (let i = 0; i < total; i++) {
      const idx = (this.pointer + i) % total;
      const candidate = this.keys[idx];
      if (candidate.cooldownUntil <= now) {
        this.pointer = (idx + 1) % total;
        candidate.usageCount += 1;
        return candidate;
      }
    }

    const earliest = [...this.keys].sort((a, b) => a.cooldownUntil - b.cooldownUntil)[0];
    earliest.usageCount += 1;
    return earliest;
  }

  markRateLimited(keyId, customCooldownMs = null) {
    const target = this.keys.find((k) => k.id === keyId);
    if (target) {
      target.errorCount += 1;
      target.cooldownUntil = Date.now() + (customCooldownMs || this.cooldownMs);
      console.warn(`[XERIF-AI KeyPool:${this.name}] ⚠️ تم عزل ${keyId} مؤقتاً بسبب ضغط الطلبات.`);
    }
  }
}