import { Router } from 'express';
import {
  uploadFingerprint,
  getFingerprintLibrary,
  addFingerprintToLibrary,
} from '../controllers/fingerprintController';
import { getReports, getReportById, getOverviewStats } from '../controllers/reportController';
import {
  getBaselineConfig,
  updateBaselineConfig,
  getWebhookConfig,
  updateWebhookConfig,
  testWebhook,
  getProbeConfig,
  getProbeScript,
} from '../controllers/configController';
import {
  runAggregation,
  getAggregationResult,
  applyBaselineSuggestion,
} from '../controllers/aggregationController';

const router = Router();

router.post('/fingerprint/upload', uploadFingerprint);
router.get('/fingerprints', getFingerprintLibrary);
router.post('/fingerprints', addFingerprintToLibrary);

router.get('/fingerprints/baseline', getBaselineConfig);
router.put('/fingerprints/baseline', updateBaselineConfig);

router.get('/reports', getReports);
router.get('/reports/:id', getReportById);

router.get('/probe/config', getProbeConfig);
router.get('/probe/script', getProbeScript);

router.get('/settings/webhook', getWebhookConfig);
router.put('/settings/webhook', updateWebhookConfig);
router.post('/webhook/test', testWebhook);

router.get('/stats/overview', getOverviewStats);

router.post('/aggregation/run', runAggregation);
router.get('/aggregation/result', getAggregationResult);
router.post('/aggregation/apply/:browserName', applyBaselineSuggestion);

export default router;
