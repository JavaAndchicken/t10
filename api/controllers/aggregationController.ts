import type { Request, Response } from 'express';
import * as Aggregator from '../services/FingerprintAggregator';

export async function runAggregation(req: Request, res: Response) {
  try {
    const result = await Aggregator.runAggregation();
    return res.json({ success: true, result });
  } catch (error) {
    console.error('[API] runAggregation error:', error);
    return res.status(500).json({ error: 'Failed to run aggregation' });
  }
}

export async function getAggregationResult(req: Request, res: Response) {
  try {
    const result = await Aggregator.getAggregationResult();
    if (!result) {
      return res.json({ result: null });
    }
    return res.json({ result });
  } catch (error) {
    console.error('[API] getAggregationResult error:', error);
    return res.status(500).json({ error: 'Failed to get aggregation result' });
  }
}

export async function applyBaselineSuggestion(req: Request, res: Response) {
  try {
    const { browserName } = req.params;
    const updated = await Aggregator.applyBaselineSuggestion(browserName);
    return res.json({ success: true, baselineConfig: updated });
  } catch (error: any) {
    console.error('[API] applyBaselineSuggestion error:', error);
    return res.status(400).json({ error: error.message || 'Failed to apply suggestion' });
  }
}
