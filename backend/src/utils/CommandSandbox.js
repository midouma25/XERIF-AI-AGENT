import { spawn } from 'node:child_process';
import path from 'node:path';

const DESTRUCTIVE_PATTERNS = [
  /rm\s+-rf\s+\//i,
  /rm\s+-rf\s+\*/i,
  /del\s+\/s\s+\/q\s+[a-z]:\\/i,
  /rd\s+\/s\s+\/q\s+[a-z]:\\/i,
  /rmdir\s+\/s\s+\/q\s+[a-z]:\\/i,
  /format\s+[a-z]:/i,
  /reg\s+delete/i,
  /shutdown(\.exe)?\s+/i,
  /taskkill\s+\/f\s+\/im\s+node\.exe/i,
  /:\(\)\{\s*:\|:&\s*\};:/, // Fork bomb
  /Remove-Item\s+.*-Recurse\s+.*-Force\s+[a-z]:\\/i,
];

const FORBIDDEN_SYSTEM_ROOTS = [
  'c:\\windows',
  'c:\\program files',
  'c:\\program files (x86)',
  'c:\\programdata',
  'c:\\users\\default',
];

export class CommandSandbox {
  /**
   * التحقق من أمان مسار العمل ومنع الوصول لمجلدات النظام الحساسة
   */
  static validateWorkspaceBoundary(targetCwd) {
    const resolved = path.resolve(targetCwd || process.cwd());
    const normalized = resolved.toLowerCase();

    for (const sysRoot of FORBIDDEN_SYSTEM_ROOTS) {
      if (normalized === sysRoot || normalized.startsWith(`${sysRoot}\\`)) {
        throw new Error(`Security Sandbox Block: يحظر تنفيذ الأوامر داخل مسار النظام "${resolved}".`);
      }
    }
    return resolved;
  }

  /**
   * فحص الأمر ضد الأنماط التدميرية واقتباس مسارات Windows ذات المسافات تلقائياً
   */
  static sanitizeAndValidateCommand(rawCommand) {
    if (!rawCommand || typeof rawCommand !== 'string' || !rawCommand.trim()) {
      throw new Error('Security Sandbox Block: الأمر فارغ أو غير صالح.');
    }

    const trimmed = rawCommand.trim();
    for (const pattern of DESTRUCTIVE_PATTERNS) {
      if (pattern.test(trimmed)) {
        throw new Error(`Security Sandbox Block: تم حظر الأمر لاحتوائه على نمط تدميري خطير (${pattern}).`);
      }
    }

    // اقتباس تلقائي لمسارات E:\XERIF-AI AGENT غير المقتبسة إن وُجدت
    const safeCommand = trimmed.replace(
      /(?<!["'])([A-Za-z]:\\(?:[^\\/:*?"<>|\r\n]+\\)*[^\\/:*?"<>|\r\n]*\s+[^\\/:*?"<>|\r\n]*)(?!["'])/g,
      '"$1"'
    );

    return safeCommand;
  }

  /**
   * تنفيذ معزول مع مهلة زمنية صارمة وإنهاء كامل لشجرة العمليات على Windows
   */
  static execute(rawCommand, { cwd = process.cwd(), timeoutMs = 30_000 } = {}) {
    const safeCwd = this.validateWorkspaceBoundary(cwd);
    const safeCommand = this.sanitizeAndValidateCommand(rawCommand);
    const startTime = Date.now();

    return new Promise((resolve, reject) => {
      const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', safeCommand], {
        cwd: safeCwd,
        windowsHide: true,
      });

      let stdout = '';
      let stderr = '';
      let timedOut = false;

      const timer = setTimeout(() => {
        timedOut = true;
        if (child.pid) {
          spawn('taskkill', ['/pid', String(child.pid), '/f', '/t'], { windowsHide: true });
        } else {
          child.kill('SIGKILL');
        }
      }, timeoutMs);

      child.stdout.on('data', (chunk) => {
        if (stdout.length < 16_000) stdout += chunk.toString('utf-8');
      });

      child.stderr.on('data', (chunk) => {
        if (stderr.length < 16_000) stderr += chunk.toString('utf-8');
      });

      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        const durationMs = Date.now() - startTime;

        if (timedOut) {
          const timeoutErr = new Error(`Command execution timed out after ${timeoutMs}ms.`);
          timeoutErr.stdout = stdout;
          timeoutErr.stderr = `${stderr}\n[SANDBOX TIMEOUT]: تم إنهاء العملية لتجاوزها المهلة الزمنية (${timeoutMs}ms).`;
          timeoutErr.code = 124;
          return reject(timeoutErr);
        }

        if (code !== 0) {
          const execErr = new Error(`Command exited with code ${code}`);
          execErr.stdout = stdout;
          execErr.stderr = stderr;
          execErr.code = code ?? 1;
          return reject(execErr);
        }

        resolve({
          stdout: stdout.trim(),
          stderr: stderr.trim(),
          exitCode: 0,
          durationMs,
          cwd: safeCwd,
          sanitizedCommand: safeCommand,
        });
      });
    });
  }
}