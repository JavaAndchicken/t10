import type {
  DetectionReport,
  BrowserFingerprint,
  OverviewStats,
  BaselineConfig,
  WebhookConfig,
  ProbeFeatureConfig,
  AggregationResult,
} from '../../shared/types';

const API_BASE = '/api';

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(API_BASE + url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }
  return res.json();
}

export const api = {
  getOverviewStats: () => request<{ stats: OverviewStats }>('/stats/overview').then(r => r.stats),

  getReports: (page = 1, pageSize = 20, projectName?: string) => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (projectName) params.set('projectName', projectName);
    return request<{ reports: any[]; total: number; page: number; pageSize: number }>(`/reports?${params}`);
  },

  getReport: (id: string) => request<{ report: DetectionReport }>(`/reports/${id}`).then(r => r.report),

  getFingerprintLibrary: (browserName?: string) => {
    const params = browserName ? `?browserName=${encodeURIComponent(browserName)}` : '';
    return request<{ fingerprints: any[] }>(`/fingerprints${params}`).then(r => r.fingerprints);
  },

  uploadFingerprint: (fingerprint: BrowserFingerprint, projectName = 'default', pageUrl = location.href) =>
    request<{ success: boolean; report: DetectionReport }>('/fingerprint/upload', {
      method: 'POST',
      body: JSON.stringify({ fingerprint, projectName, pageUrl }),
    }),

  getBaselineConfig: () => request<{ baselineConfig: BaselineConfig }>('/fingerprints/baseline').then(r => r.baselineConfig),
  updateBaselineConfig: (config: Omit<BaselineConfig, 'updatedAt'>) =>
    request<{ success: boolean; baselineConfig: BaselineConfig }>('/fingerprints/baseline', {
      method: 'PUT',
      body: JSON.stringify(config),
    }).then(r => r.baselineConfig),

  getWebhookConfig: () => request<{ webhookConfig: WebhookConfig }>('/settings/webhook').then(r => r.webhookConfig),
  updateWebhookConfig: (config: WebhookConfig) =>
    request<{ success: boolean; webhookConfig: WebhookConfig }>('/settings/webhook', {
      method: 'PUT',
      body: JSON.stringify(config),
    }).then(r => r.webhookConfig),
  testWebhook: (webhookUrl: string) =>
    request<{ success: boolean }>('/webhook/test', {
      method: 'POST',
      body: JSON.stringify({ webhookUrl }),
    }).then(r => r.success),

  getProbeConfig: () => request<{ features: ProbeFeatureConfig[] }>('/probe/config').then(r => r.features),
  getProbeScript: () => fetch(API_BASE + '/probe/script').then(r => r.text()),

  runAggregation: () => request<{ success: boolean; result: AggregationResult }>('/aggregation/run', {
    method: 'POST',
  }).then(r => r.result),

  getAggregationResult: () => request<{ result: AggregationResult | null }>('/aggregation/result').then(r => r.result),

  applyBaselineSuggestion: (browserName: string) =>
    request<{ success: boolean; baselineConfig: BaselineConfig }>(`/aggregation/apply/${encodeURIComponent(browserName)}`, {
      method: 'POST',
    }).then(r => r.baselineConfig),
};
