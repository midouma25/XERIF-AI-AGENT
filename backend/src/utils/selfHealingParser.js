export class SelfHealingParser {
  static stripThinkingBlocks(rawText) {
    if (!rawText || typeof rawText !== 'string') return '';
    return rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  }

  static parseJSON(rawText, requiredKeys = []) {
    const cleaned = this.stripThinkingBlocks(rawText);
    if (!cleaned) {
      throw new Error('Empty response received from model.');
    }

    // 1. إزالة أي إطار كود خارجي مهما كان اسمه (```json أو ```markdown أو ```)
    let withoutFences = cleaned;
    const fencedMatch = cleaned.match(/```[a-zA-Z0-9_-]*\s*([\s\S]*?)\s*```/);
    if (fencedMatch && fencedMatch[1]) {
      withoutFences = fencedMatch[1].trim();
    }

    // 2. استخراج أول كائن { ... } أو مصفوفة [ ... ] متوازنة بدقة
    let candidate = withoutFences;
    const objectStart = withoutFences.indexOf('{');
    const arrayStart = withoutFences.indexOf('[');
    let startIdx = -1;
    let openChar = '{';
    let closeChar = '}';

    if (objectStart !== -1 && (arrayStart === -1 || objectStart < arrayStart)) {
      startIdx = objectStart;
    } else if (arrayStart !== -1) {
      startIdx = arrayStart;
      openChar = '[';
      closeChar = ']';
    }

    if (startIdx !== -1) {
      let depth = 0;
      let inString = false;
      let escapeNext = false;

      for (let i = startIdx; i < withoutFences.length; i++) {
        const ch = withoutFences[i];
        if (escapeNext) {
          escapeNext = false;
          continue;
        }
        if (ch === '\\') {
          escapeNext = true;
          continue;
        }
        if (ch === '"') {
          inString = !inString;
          continue;
        }
        if (!inString) {
          if (ch === openChar) depth++;
          else if (ch === closeChar) {
            depth--;
            if (depth === 0) {
              candidate = withoutFences.slice(startIdx, i + 1);
              break;
            }
          }
        }
      }
    }

    // 3. إصلاح الفواصل الزائدة ورموز التحكم غير الصالحة
    const healedJsonString = candidate
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/[\u0000-\u0019]+/g, ' ');

    const parsed = JSON.parse(healedJsonString);

    if (requiredKeys.length > 0 && typeof parsed === 'object' && parsed !== null) {
      const missing = requiredKeys.filter((key) => !(key in parsed));
      if (missing.length > 0) {
        throw new Error(`JSON missing required keys: ${missing.join(', ')}`);
      }
    }

    return parsed;
  }

  static extractCodeBlocks(rawText) {
    const cleaned = this.stripThinkingBlocks(rawText);
    const blocks = [];
    const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let match;

    while ((match = regex.exec(cleaned)) !== null) {
      blocks.push({
        language: match[1] || 'plaintext',
        code: match[2].trim(),
      });
    }

    return blocks;
  }
}