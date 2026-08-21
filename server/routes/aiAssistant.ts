import { Router, Request, Response } from 'express';
import { geminiAssistantService } from '../services/geminiAssistant.js';

export const aiAssistantRouter = Router();

// POST /api/ai/assistant - Inquire with Gemini AI Assistant on Chennai civic issues
aiAssistantRouter.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { message, context, conversationHistory } = req.body;

    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Message query is required' });
      return;
    }

    const response = await geminiAssistantService.handleCivicInquiry({
      message,
      context,
      conversationHistory,
    });

    res.json(response);
  } catch (error: any) {
    console.error('[aiAssistantRouter] Error:', error);
    res.status(500).json({
      error: 'Failed to process AI urban inquiry',
      details: error.message,
    });
  }
});
