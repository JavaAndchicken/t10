import type { Request, Response } from 'express';
import type { BrowserFingerprint } from '../../shared/types';
import * as Service from '../services/UnifiedService';

export async function uploadFingerprint(req: Request, res: Response) {
  try {
    const fingerprint = req.body.fingerprint as BrowserFingerprint;
    const projectName = req.body.projectName || 'default';
    const pageUrl = req.body.pageUrl || 'unknown';
    if (!fingerprint || !fingerprint.features || !fingerprint.fingerprintHash) {
      return res.status(400).json({ error: 'Invalid fingerprint data' });
    }
    const report = await Service.generateReport(fingerprint, projectName, pageUrl);
    return res.json({ success: true, report });
  } catch (error) {
    console.error('[API] uploadFingerprint error:', error);
    return res.status(500).json({ error: 'Failed to process fingerprint' });
  }
}

export async function getFingerprintLibrary(req: Request, res: Response) {
  try {
    const { browserName } = req.query;
    const fingerprints = await Service.getFingerprintLibrary(browserName as string | undefined);
    return res.json({ fingerprints });
  } catch (error) {
    console.error('[API] getFingerprintLibrary error:', error);
    return res.status(500).json({ error: 'Failed to get fingerprint library' });
  }
}

export async function addFingerprintToLibrary(req: Request, res: Response) {
  try {
    const fingerprint = req.body as BrowserFingerprint;
    const doc = await Service.saveFingerprint(fingerprint, true);
    return res.json({ success: true, id: (doc as any)._id || 'saved' });
  } catch (error) {
    console.error('[API] addFingerprintToLibrary error:', error);
    return res.status(500).json({ error: 'Failed to add fingerprint' });
  }
}
