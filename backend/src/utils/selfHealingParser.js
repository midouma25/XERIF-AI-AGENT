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

    let withoutFences = cleaned;
    const fencedMatch = cleaned.match(/```[a-zA-Z0-9_-]*\s*([\s\S]*?)\s*```/);
    if (fencedMatch && fencedMatch[1]) {
      withoutFences = fencedMatch[1].trim();
    }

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

    // إصلاح أخطاء شائعة في JSON النماذج مثل "key",":", "" أو الفواصل الزائدة
    let healedJsonString = candidate
      .replace(/"\s*,\s*":"\s*,\s*/g, '": ')
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/[\u0000-\u0019]+/g, ' ');

    // إغلاق الأقواس المفتوحة إذا انقطع رد النموذج في النهاية
    const openBraces = (healedJsonString.match(/\{/g) || []).length;
    const closeBraces = (healedJsonString.match(/\}/g) || []).length;
    if (openBraces > closeBraces) {
      healedJsonString += '}'.repeat(openBraces - closeBraces);
    }
    const openBrackets = (healedJsonString.match(/\[/g) || []).length;
    const closeBrackets = (healedJsonString.match(/\]/g) || []).length;
    if (openBrackets > closeBrackets) {
      healedJsonString += ']'.repeat(openBrackets - closeBrackets);
    }

    let parsed = JSON.parse(healedJsonString);

    // فك التغليف التلقائي إذا أعاد النموذج مصفوفة تحتوي على كائن قرار واحد
    if (Array.isArray(parsed) && parsed.length === 1 && typeof parsed[0] === 'object' && parsed[0] !== null) {
      parsed = parsed[0];
    }

    if (requiredKeys.length > 0 && typeof parsed === 'object' && parsed !== null) {
      const missing = requiredKeys.filter((key) => !(key in parsed));
      if (missing.length > 0) {
        throw new Error(`JSON missing required keys: ${missing.join(', ')}`);
      }
    }

    return parsed;
  }

  /**
   * استخراج نص مقروء نظيف ومنع تسرب JSON خام إلى واجهة المستخدم عند تعثر التحليل
   */
  static extractReadableFallback(rawText) {
    const cleaned = this.stripThinkingBlocks(rawText);
    const finalMatch = cleaned.match(/"finalResponse"\s*:\s*"([\s\S]*?)(?:"\s*\}|"$)/);
    if (finalMatch && finalMatch[1]?.trim()) {
      return finalMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\').trim();
    }
    if (cleaned.trim().startsWith('{') || cleaned.trim().startsWith('[')) {
      return '⚠️ تعذر تحليل استجابة النموذج المهيكلة لهذه الخطوة. يرجى إعادة المحاولة أو التبديل إلى الوضع السحابي.';
    }
    return cleaned;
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