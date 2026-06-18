import type { Request, Response } from 'express';
import type { BaselineConfig, WebhookConfig } from '../../shared/types';
import * as Service from '../services/UnifiedService';

export async function getBaselineConfig(req: Request, res: Response) {
  try {
    const config = await Service.getBaselineConfig();
    return res.json({ baselineConfig: config });
  } catch (error) {
    console.error('[API] getBaselineConfig error:', error);
    return res.status(500).json({ error: 'Failed to get config' });
  }
}

export async function updateBaselineConfig(req: Request, res: Response) {
  try {
    const baseline = req.body as Omit<BaselineConfig, 'updatedAt'>;
    const updated = await Service.updateBaselineConfig(baseline);
    return res.json({ success: true, baselineConfig: updated });
  } catch (error) {
    console.error('[API] updateBaselineConfig error:', error);
    return res.status(500).json({ error: 'Failed to update config' });
  }
}

export async function getWebhookConfig(req: Request, res: Response) {
  try {
    const config = await Service.getWebhookConfig();
    return res.json({ webhookConfig: config });
  } catch (error) {
    console.error('[API] getWebhookConfig error:', error);
    return res.status(500).json({ error: 'Failed to get webhook config' });
  }
}

export async function updateWebhookConfig(req: Request, res: Response) {
  try {
    const webhookConfig = req.body as WebhookConfig;
    const updated = await Service.updateWebhookConfig(webhookConfig);
    return res.json({ success: true, webhookConfig: updated });
  } catch (error) {
    console.error('[API] updateWebhookConfig error:', error);
    return res.status(500).json({ error: 'Failed to update webhook config' });
  }
}

export async function testWebhook(req: Request, res: Response) {
  try {
    const { webhookUrl } = req.body;
    if (!webhookUrl) return res.status(400).json({ error: 'Webhook URL is required' });
    const success = await Service.sendTestWebhook(webhookUrl);
    return res.json({ success });
  } catch (error) {
    console.error('[API] testWebhook error:', error);
    return res.status(500).json({ error: 'Failed to send test message' });
  }
}

export async function getProbeConfig(req: Request, res: Response) {
  try {
    return res.json({ features: Service.getProbeFeatures() });
  } catch (error) {
    console.error('[API] getProbeConfig error:', error);
    return res.status(500).json({ error: 'Failed to get probe config' });
  }
}

export async function getProbeScript(req: Request, res: Response) {
  try {
    const script = Service.generateProbeScript();
    res.setHeader('Content-Type', 'application/javascript');
    return res.send(script);
  } catch (error) {
    console.error('[API] getProbeScript error:', error);
    return res.status(500).json({ error: 'Failed to generate probe script' });
  }
}
