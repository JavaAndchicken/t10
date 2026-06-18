import type { Request, Response } from 'express';
import * as Service from '../services/UnifiedService';

export async function getReports(req: Request, res: Response) {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const projectName = req.query.projectName as string | undefined;
    const result = await Service.getReports(page, pageSize, projectName);
    return res.json(result);
  } catch (error) {
    console.error('[API] getReports error:', error);
    return res.status(500).json({ error: 'Failed to get reports' });
  }
}

export async function getReportById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const report = await Service.getReportById(id);
    if (!report) return res.status(404).json({ error: 'Report not found' });
    return res.json({ report });
  } catch (error) {
    console.error('[API] getReportById error:', error);
    return res.status(500).json({ error: 'Failed to get report' });
  }
}

export async function getOverviewStats(req: Request, res: Response) {
  try {
    const stats = await Service.getOverviewStats();
    return res.json({ stats });
  } catch (error) {
    console.error('[API] getOverviewStats error:', error);
    return res.status(500).json({ error: 'Failed to get stats' });
  }
}
