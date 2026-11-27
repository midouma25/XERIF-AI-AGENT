export class KeyPool {
  constructor(prefix, keys = [], defaultCooldownMs = 60_000) {
    this.prefix = prefix;
    this.defaultCooldownMs = defaultCooldownMs;
    this.pointer = 0;
    this.keys = (Array.isArray(keys) ? keys : [])
      .filter((k) => typeof k === 'string' && k.trim().length > 0)
      .map((value, idx) => ({
        id: `${prefix}_KEY_${idx + 1}`,
        value: value.trim(),
        cooldownUntil: 0,
        quarantineReason: null,
        usageCount: 0,
        errorCount: 0,
      }));
  }

  /**
   * يعيد true فقط إذا كان هناك مفتاح واحد على الأقل جاهز للعمل حالياً
   * مما يجعل ModelRouter يتجاوز المزوّد في 0ms إذا كانت كل مفاتيحه معزولة
   */
  hasKeys() {
    if (this.keys.length === 0) return false;
    const now = Date.now();
    return this.keys.some((k) => k.cooldownUntil <= now);
  }

  getNextKey() {
    if (this.keys.length === 0) return null;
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

  markRateLimited(keyId, customCooldownMs = null, reason = 'RATE_LIMIT') {
    const target = this.keys.find((k) => k.id === keyId);
    if (target) {
      const duration = customCooldownMs || this.defaultCooldownMs;
      target.errorCount += 1;
      target.cooldownUntil = Date.now() + duration;
      target.quarantineReason = reason;
      const label = duration >= 3_600_000 ? `${Math.round(duration / 3_600_000)}h` : `${Math.round(duration / 1000)}s`;
      console.warn(`[XERIF-AI KeyPool:${this.prefix}] ⚠️ تم عزل ${keyId} لمدة ${label} (${reason}).`);
    }
  }

  getStats() {
    const now = Date.now();
    return {
      provider: this.prefix,
      totalKeys: this.keys.length,
      availableKeys: this.keys.filter((k) => k.cooldownUntil <= now).length,
      details: this.keys.map((k) => ({
        id: k.id,
        status:
          k.cooldownUntil <= now
            ? 'READY'
            : `${k.quarantineReason || 'COOLDOWN'} (${Math.ceil((k.cooldownUntil - now) / 1000)}s)`,
        usageCount: k.usageCount,
        errorCount: k.errorCount,
      })),
    };
  }
}