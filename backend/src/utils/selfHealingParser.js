/**
 * XERIF-AI Self-Healing Parser (Silicon Valley Production Edition)
 * يعالج: كتل التفكير، JSON المقطوع، مسارات ويندوز غير المهربة، وترويسات النصوص المضللة
 */
export class SelfHealingParser {
  /**
   * إزالة وسوم التفكير الداخلي (<think>...</think>) من نماذج الاستدلال
   */
  static stripThinkingBlocks(rawText) {
    if (!rawText || typeof rawText !== 'string') return '';
    let cleaned = rawText
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/<thinking>[\s\S]*?<\/thinking>/gi, '')
      .trim();

    // في حال انقطع النموذج داخل وسم <think> مفتوح قبل الإغلاق، نقتطع ما قبله إذا وُجد كائن JSON
    if (/^<think>/i.test(cleaned)) {
      const jsonStart = cleaned.indexOf('{');
      if (jsonStart !== -1) {
        cleaned = cleaned.slice(jsonStart);
      }
    }

    return cleaned.trim();
  }

  /**
   * تحديد نقطة البداية الحقيقية لـ JSON وتجاهل الترويسات غير الصالحة مثل [ Requests ]
   */
  static findJsonStartIndex(text) {
    const objectStart = text.indexOf('{');
    let searchFrom = 0;

    while (searchFrom < text.length) {
      const arrayStart = text.indexOf('[', searchFrom);
      if (arrayStart === -1) break;

      // إذا كان الكائن '{' يسبق المصفوفة '[' فالأولوية للكائن
      if (objectStart !== -1 && objectStart < arrayStart) {
        return objectStart;
      }

      // التحقق من أن '[' بداية مصفوفة JSON حقيقية وليست ترويسة نصية مثل [ Requests ]
      const afterBracket = text.slice(arrayStart + 1).trimStart();
      if (/^[\{\[\"\d\-tfn\]]/.test(afterBracket)) {
        return arrayStart;
      }

      searchFrom = arrayStart + 1;
    }

    return objectStart;
  }

  /**
   * آلة حالة لإصلاح JSON المقطوع، مسارات ويندوز، والأسطر الجديدة غير المهربة داخل السلاسل
   */
  static repairJsonStateMachine(rawCandidate) {
    // إصلاح شذوذ التنسيق الشائع في النماذج مثل "key",":", ""
    const preNormalized = rawCandidate.replace(/"\s*,\s*":"\s*,\s*/g, '": ');

    let result = '';
    const stack = [];
    let inString = false;
    let escaped = false;

    for (let i = 0; i < preNormalized.length; i++) {
      const ch = preNormalized[i];

      if (inString) {
        if (escaped) {
          const isValidUnicode = ch === 'u' && /^[0-9a-fA-F]{4}$/.test(preNormalized.slice(i + 1, i + 5));
          if ('"\\/bfnrt'.includes(ch) || isValidUnicode) {
            result += ch;
          } else {
            // تصحيح مسارات ويندوز مثل E:\XERIF أو \workspace تلقائياً
            result += '\\' + ch;
          }
          escaped = false;
          continue;
        }

        if (ch === '\\') {
          result += ch;
          escaped = true;
          continue;
        }

        if (ch === '"') {
          inString = false;
          result += ch;
          continue;
        }

        // تهريب محارف التحكم والأسطر الجديدة الخام داخل النصوص
        if (ch === '\n') {
          result += '\\n';
          continue;
        }
        if (ch === '\r') {
          result += '\\r';
          continue;
        }
        if (ch === '\t') {
          result += '\\t';
          continue;
        }
        if (ch.charCodeAt(0) < 0x20) {
          result += ' ';
          continue;
        }

        result += ch;
      } else {
        if (ch === '"') {
          inString = true;
          result += ch;
        } else if (ch === '{' || ch === '[') {
          stack.push(ch);
          result += ch;
        } else if (ch === '}' || ch === ']') {
          const expectedOpen = ch === '}' ? '{' : '[';
          if (stack.length > 0 && stack[stack.length - 1] === expectedOpen) {
            // إزالة الفاصلة الزائدة قبل الإغلاق إن وُجدت
            result = result.replace(/,\s*$/, '');
            stack.pop();
            result += ch;

            // التوقف فور اكتمال الكائن الجذري لتجاهل أي نص إضافي بعد JSON
            if (stack.length === 0) {
              return result;
            }
          }
        } else {
          result += ch;
        }
      }
    }

    // --- مرحلة الإنقاذ إذا انقطع رد النموذج في المنتصف (Truncated Response) ---
    if (escaped) {
      result = result.slice(0, -1);
    }

    if (inString) {
      result += '"';
    }

    // إزالة أي مفتاح ناقص أو فاصلة معلقة في نهاية النص المقطوع
    result = result
      .replace(/,\s*"[^"]*"\s*:\s*$/, '')
      .replace(/,\s*"[^"]*"\s*$/, '')
      .replace(/,\s*$/, '');

    // إغلاق جميع الأقواس المفتوحة بالترتيب العكسي
    while (stack.length > 0) {
      const open = stack.pop();
      result += open === '{' ? '}' : ']';
    }

    return result;
  }

  /**
   * تحليل وإصلاح JSON مع التحقق من المفاتيح الإلزامية
   */
  static parseJSON(rawText, requiredKeys = []) {
    const cleaned = this.stripThinkingBlocks(rawText);
    if (!cleaned) {
      const err = new Error('Empty response received from model.');
      err.isFormatError = true;
      throw err;
    }

    let withoutFences = cleaned;
    const fencedMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)(?:```|$)/i);
    if (fencedMatch && fencedMatch[1] && (fencedMatch[1].trim().startsWith('{') || fencedMatch[1].trim().startsWith('['))) {
      withoutFences = fencedMatch[1].trim();
    }

    const startIdx = this.findJsonStartIndex(withoutFences);
    if (startIdx === -1) {
      const err = new Error(`No valid JSON structure found in response: "${withoutFences.slice(0, 45)}..."`);
      err.isFormatError = true;
      throw err;
    }

    const candidate = withoutFences.slice(startIdx);
    const healedJsonString = this.repairJsonStateMachine(candidate);

    let parsed;
    try {
      parsed = JSON.parse(healedJsonString);
    } catch (jsonErr) {
      const err = new Error(`Unrecoverable JSON syntax: ${jsonErr.message}`);
      err.isFormatError = true;
      throw err;
    }

    // فك التغليف التلقائي إذا أعاد النموذج مصفوفة تحتوي على كائن قرار واحد
    if (Array.isArray(parsed) && parsed.length === 1 && typeof parsed[0] === 'object' && parsed[0] !== null) {
      parsed = parsed[0];
    }

    if (requiredKeys.length > 0 && typeof parsed === 'object' && parsed !== null) {
      const missing = requiredKeys.filter((key) => !(key in parsed) || parsed[key] === undefined);
      if (missing.length > 0) {
        const err = new Error(`JSON missing required keys: ${missing.join(', ')}`);
        err.isFormatError = true;
        throw err;
      }
    }

    return parsed;
  }

  /**
   * استخراج نص مقروء نظيف ومنع تسرب JSON خام إلى واجهة المستخدم عند تعثر التحليل
   */
  static extractReadableFallback(rawText) {
    const cleaned = this.stripThinkingBlocks(rawText);
    const finalMatch = cleaned.match(/"finalResponse"\s*:\s*"((?:[^"\\]|\\.)*)(?:"|$)/);
    if (finalMatch && finalMatch[1]?.trim()) {
      return finalMatch[1]
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '')
        .replace(/\\t/g, '\t')
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, '\\')
        .trim();
    }
    if (cleaned.trim().startsWith('{') || cleaned.trim().startsWith('[')) {
      return '⚠️ تعذر تحليل استجابة النموذج المهيكلة لهذه الخطوة. يرجى إعادة المحاولة أو التبديل إلى الوضع السحابي.';
    }
    return cleaned;
  }

  /**
   * استخراج كتل الأكواد البرمجية لعرضها في استوديو الأكواد
   */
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