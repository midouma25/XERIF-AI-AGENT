import fs from 'node:fs/promises';
import path from 'node:path';
import { modelRouter } from '../core/router/ModelRouter.js';

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

export const visionInspectorTool = {
  name: 'vision_inspector',
  description:
    'Analyze a local image file or screenshot (UI mockup, error screenshot, diagram, or document) using multimodal vision intelligence.',
  riskLevel: 'safe',
  parameters: {
    type: 'object',
    properties: {
      imagePath: {
        type: 'string',
        description: 'Local file path to the image (e.g. E:\\Screenshots\\error.png)',
      },
      question: {
        type: 'string',
        description: 'Specific question or instruction about what to inspect or extract from the image',
      },
    },
    required: ['imagePath'],
  },

  async execute(args, context = {}) {
    const {
      imagePath,
      question = 'Analyze this image thoroughly. If it shows a UI or error message, explain the exact issue and provide the solution.',
    } = args;

    const resolvedPath = path.isAbsolute(imagePath)
      ? imagePath
      : path.resolve(context.workspacePath || process.cwd(), imagePath);

    const ext = path.extname(resolvedPath).toLowerCase();
    const mimeType = MIME_MAP[ext];
    if (!mimeType) {
      throw new Error(`Unsupported image format "${ext}". Supported: ${Object.keys(MIME_MAP).join(', ')}`);
    }

    const buffer = await fs.readFile(resolvedPath);
    const base64 = buffer.toString('base64');

    const result = await modelRouter.generate({
      systemPrompt:
        'You are XERIF-AI Vision Inspector. Analyze visual inputs with extreme engineering precision. Respond in the same language as the user question.',
      messages: [{ role: 'user', content: question }],
      taskType: 'vision',
      images: [{ base64, mimeType }],
    });

    return {
      imagePath: resolvedPath,
      mimeType,
      analysis: result.text,
      modelUsed: result.meta,
    };
  },
};