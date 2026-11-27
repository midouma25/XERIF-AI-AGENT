import { modelRouter } from '../core/router/ModelRouter.js';
import { CommandSandbox } from '../utils/CommandSandbox.js';

export const terminalExecutorTool = {
  name: 'terminal_executor',
  description:
    'Execute shell commands (PowerShell, Node.js, Python, npm, git) inside CommandSandbox with path protection and strict timeout. Captures stdout, stderr, exitCode, and diagnoses errors automatically.',
  riskLevel: 'destructive',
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
        description: 'Execution timeout in milliseconds (default 30000)',
      },
    },
    required: ['command'],
  },

  async execute(args, context = {}) {
    const { command, cwd, timeoutMs = 30_000 } = args;
    const workingDir = cwd || context.workspacePath || process.cwd();

    try {
      const result = await CommandSandbox.execute(command, {
        cwd: workingDir,
        timeoutMs,
      });

      return {
        success: true,
        exitCode: 0,
        command: result.sanitizedCommand,
        cwd: result.cwd,
        durationMs: result.durationMs,
        stdout: result.stdout.slice(0, 6000),
        stderr: result.stderr.slice(0, 2000),
      };
    } catch (err) {
      const stdout = (err.stdout || '').trim().slice(0, 3000);
      const stderr = (err.stderr || err.message || '').trim().slice(0, 4000);
      const exitCode = typeof err.code === 'number' ? err.code : 1;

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
        autoDebug = { rootCause: 'Command failed inside sandbox.', fixStrategy: 'Inspect stderr details.' };
      }

      return {
        success: false,
        exitCode,
        command,
        cwd: workingDir,
        stdout,
        stderr,
        autoDebug,
      };
    }
  },
};