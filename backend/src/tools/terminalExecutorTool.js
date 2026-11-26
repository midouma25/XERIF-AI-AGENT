import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { modelRouter } from '../core/router/ModelRouter.js';

const execAsync = promisify(exec);

const BLOCKED_COMMAND_PATTERNS = [
  /format\s+[a-z]:/i,
  /rm\s+-rf\s+\//i,
  /del\s+\/s\s+\/q\s+c:\\/i,
  /rd\s+\/s\s+\/q\s+c:\\/i,
  /shutdown\s+/i,
  /reg\s+delete/i,
];

export const terminalExecutorTool = {
  name: 'terminal_executor',
  description:
    'Execute shell commands (PowerShell, Node.js, Python, npm, git) in a specified working directory. Captures stdout, stderr, exitCode, and automatically diagnoses errors for self-debugging loops.',
  riskLevel: 'destructive', // محمي بنظام الموافقة Human-in-the-Loop إلا إذا فعّلت autoApproveDestructive
  parameters: {
    type: 'object',
    properties: {
      command: {
        type: 'string',
        description: 'The shell command to execute (e.g. "node script.js" or "python test.py")',
      },
      cwd: {
        type: 'string',
        description: 'Working directory path where the command should run',
      },
      timeoutMs: {
        type: 'number',
        description: 'Execution timeout in milliseconds (default 45000)',
      },
    },
    required: ['command'],
  },

  async execute(args, context = {}) {
    const { command, cwd, timeoutMs = 45_000 } = args;
    const workingDir = cwd || context.workspacePath || process.cwd();

    for (const pattern of BLOCKED_COMMAND_PATTERNS) {
      if (pattern.test(command)) {
        throw new Error(`Security Guard: Command "${command}" matches a destructive OS-level pattern and was blocked.`);
      }
    }

    const startTime = Date.now();
    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd: workingDir,
        shell: 'powershell.exe',
        timeout: timeoutMs,
        maxBuffer: 1024 * 1024 * 5, // 5MB
      });

      return {
        success: true,
        exitCode: 0,
        command,
        cwd: workingDir,
        durationMs: Date.now() - startTime,
        stdout: (stdout || '').trim().slice(0, 6000),
        stderr: (stderr || '').trim().slice(0, 2000),
      };
    } catch (err) {
      const stdout = (err.stdout || '').trim().slice(0, 3000);
      const stderr = (err.stderr || err.message || '').trim().slice(0, 4000);
      const exitCode = typeof err.code === 'number' ? err.code : 1;

      // حلقة التشخيص الذاتي التلقائية (Auto-Debug Diagnosis)
      let autoDebug = null;
      try {
        const diagRes = await modelRouter.generate({
          systemPrompt:
            'You are an expert Windows/Node/Python debugging engine. Analyze the failed terminal command and stderr, and return ONLY valid JSON: {"rootCause": "...", "fixStrategy": "...", "suggestedCommand": "..."}',
          messages: [
            {
              role: 'user',
              content: `Command: ${command}\nWorking Dir: ${workingDir}\nExit Code: ${exitCode}\nSTDERR:\n${stderr}\nSTDOUT:\n${stdout}`,
            },
          ],
          taskType: 'fast',
          temperature: 0.1,
          jsonMode: true,
        });
        autoDebug = diagRes.json;
      } catch {
        autoDebug = { rootCause: 'Command failed with non-zero exit code.', fixStrategy: 'Inspect stderr manually.' };
      }

      return {
        success: false,
        exitCode,
        command,
        cwd: workingDir,
        durationMs: Date.now() - startTime,
        stdout,
        stderr,
        autoDebug,
      };
    }
  },
};