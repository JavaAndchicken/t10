import type { BrowserFingerprint, BaselineConfig, WebhookConfig, FeatureCheck } from '../../shared/types';
import { DEFAULT_BASELINE, DEFAULT_WEBHOOK_CONFIG, PROBE_FEATURES } from '../../shared/constants';

let fingerprintIdCounter = 1;
let reportIdCounter = 1;

export interface InMemoryFingerprint {
  _id: string;
  userAgent: string;
  browserName: string;
  browserVersion: string;
  osName: string;
  osVersion: string;
  screenWidth: number;
  screenHeight: number;
  devicePixelRatio: number;
  features: FeatureCheck[];
  fingerprintHash: string;
  isLibraryEntry?: boolean;
  createdAt: Date;
}

export interface InMemoryReport {
  _id: string;
  id?: string;
  projectName: string;
  pageUrl: string;
  fingerprint: BrowserFingerprint;
  baselineVersion: string;
  risks: any[];
  totalFeatures: number;
  supportedCount: number;
  partialCount: number;
  unsupportedCount: number;
  riskSummary: { high: number; medium: number; low: number; info: number };
  createdAt?: string;
  fingerprintDoc: InMemoryFingerprint;
}

export interface InMemoryConfig {
  _id: string;
  baselineConfig: BaselineConfig;
  webhookConfig: WebhookConfig;
  updatedAt: Date;
}

export const inMemoryStore: {
  fingerprints: Map<string, InMemoryFingerprint>;
  reports: Map<string, InMemoryReport>;
  config: InMemoryConfig | null;
  initialized: boolean;
} = {
  fingerprints: new Map<string, InMemoryFingerprint>(),
  reports: new Map<string, InMemoryReport>(),
  config: null,
  initialized: false,
};

export function generateMockFingerprint(browserName: string, browserVersion: string, osName = 'Windows', osVersion = '11'): InMemoryFingerprint {
  const features = PROBE_FEATURES.map(f => {
    const versionNum = parseInt(browserVersion, 10) || 100;
    const olderVersion: Record<string, number> = {
      'css-container-queries': 105, 'css-has-selector': 105, 'css-nesting': 112, 'css-view-transitions': 111,
      'css-subgrid': 117, 'es-optional-chaining': 80, 'es-nullish-coalescing': 80, 'es-top-level-await': 89,
      'es-private-class-fields': 84, 'es-array-at': 92, 'es-object-has-own': 93, 'es-bigint': 67,
      'api-resize-observer': 85, 'api-intersection-observer': 60, 'api-abort-controller': 66,
      'api-customelements': 66, 'api-shadowdom': 66, 'api-requestidlecallback': 47, 'api-web-share': 89,
      'api-clipboard': 66, 'api-service-worker': 50, 'api-webgl2': 56,
    };
    const threshold = olderVersion[f.key] ?? 40;
    const supported = versionNum >= threshold;
    return {
      key: f.key, name: f.name, category: f.category, supported, partialSupport: false,
    };
  });

  const sorted = [...features].sort((a, b) => a.key.localeCompare(b.key));
  const signature = sorted.map(f => `${f.key}:${f.supported ? 1 : 0}`).join('|');
  let hash = 0;
  for (let i = 0; i < signature.length; i++) {
    hash = ((hash << 5) - hash) + signature.charCodeAt(i);
    hash |= 0;
  }
  const fingerprintHash = 'fp_' + Math.abs(hash).toString(16);

  return {
    _id: 'fp_' + (fingerprintIdCounter++),
    userAgent: `Mozilla/5.0 (${osName} ${osVersion}) AppleWebKit/537.36 (KHTML, like Gecko) ${browserName}/${browserVersion}.0 Safari/537.36`,
    browserName, browserVersion, osName, osVersion,
    screenWidth: 1920, screenHeight: 1080, devicePixelRatio: 1,
    features, fingerprintHash, createdAt: new Date(),
  };
}

export function generateMockRisks(features: FeatureCheck[]): any[] {
  const risks: any[] = [];
  for (const f of features) {
    if (!f.supported) {
      risks.push({
        featureKey: f.key, featureName: f.name, category: f.category,
        riskLevel: f.category === 'webapi' || f.category === 'es' ? 'high' : 'medium',
        description: `${f.name} 在当前浏览器中不被支持`,
        baselineSupport: true, currentSupport: false, affectedBrowsers: [],
      });
    }
  }
  return risks;
}

export function generateMockReport(projectName: string, pageUrl: string, browserName: string, browserVersion: string, daysAgo = 0): InMemoryReport {
  const fingerprint = generateMockFingerprint(browserName, browserVersion);
  const risks = generateMockRisks(fingerprint.features);
  const totalFeatures = fingerprint.features.length;
  const supportedCount = fingerprint.features.filter(f => f.supported).length;
  const unsupportedCount = totalFeatures - supportedCount;
  const createdAt = new Date();
  createdAt.setDate(createdAt.getDate() - daysAgo);

  const browserFingerprint: BrowserFingerprint = {
    userAgent: fingerprint.userAgent,
    browserName: fingerprint.browserName,
    browserVersion: fingerprint.browserVersion,
    osName: fingerprint.osName,
    osVersion: fingerprint.osVersion,
    screenWidth: fingerprint.screenWidth,
    screenHeight: fingerprint.screenHeight,
    devicePixelRatio: fingerprint.devicePixelRatio,
    features: fingerprint.features,
    fingerprintHash: fingerprint.fingerprintHash,
    createdAt: fingerprint.createdAt.toISOString(),
  };

  const rptId = 'rpt_' + (reportIdCounter++);
  return {
    _id: rptId, id: rptId,
    projectName, pageUrl,
    fingerprint: browserFingerprint,
    baselineVersion: (DEFAULT_BASELINE as any)[browserName.toLowerCase()] || '90',
    risks, totalFeatures, supportedCount, partialCount: 0, unsupportedCount,
    riskSummary: {
      high: risks.filter((r: any) => r.riskLevel === 'high').length,
      medium: risks.filter((r: any) => r.riskLevel === 'medium').length,
      low: risks.filter((r: any) => r.riskLevel === 'low').length,
      info: risks.filter((r: any) => r.riskLevel === 'info').length,
    },
    createdAt: createdAt.toISOString(),
    fingerprintDoc: fingerprint,
  };
}

export async function initMockData() {
  if (inMemoryStore.initialized) return;

  const browsers: Array<[string, string, number]> = [
    ['Chrome', '130', 0], ['Chrome', '120', 1], ['Chrome', '85', 2],
    ['Firefox', '128', 0], ['Firefox', '100', 3], ['Safari', '17', 1],
    ['Safari', '13', 4], ['Edge', '130', 2], ['Edge', '90', 5],
  ];

  const projects = ['legacy-admin', 'ecommerce-frontend', 'marketing-site'];
  const pages = ['/dashboard', '/products/list', '/checkout', '/user/profile', '/home'];

  for (const [browser, version, days] of browsers) {
    const proj = projects[Math.floor(Math.random() * projects.length)];
    const page = pages[Math.floor(Math.random() * pages.length)];
    const report = generateMockReport(proj, page, browser, version, days);
    inMemoryStore.fingerprints.set(report.fingerprintDoc._id, report.fingerprintDoc);
    inMemoryStore.reports.set(report._id, report);
  }

  ['Chrome', 'Firefox', 'Safari', 'Edge'].forEach(browser => {
    ['90', '100', '110', '120', '130'].forEach(ver => {
      const fp = generateMockFingerprint(browser, ver);
      fp.isLibraryEntry = true;
      inMemoryStore.fingerprints.set(fp._id, fp);
    });
  });

  const defaultWebhook: WebhookConfig = {
    enabled: DEFAULT_WEBHOOK_CONFIG.enabled,
    feishuWebhookUrl: DEFAULT_WEBHOOK_CONFIG.feishuWebhookUrl,
    triggerOnRiskLevels: [...DEFAULT_WEBHOOK_CONFIG.triggerOnRiskLevels] as any,
    notifyChannel: DEFAULT_WEBHOOK_CONFIG.notifyChannel,
  };

  inMemoryStore.config = {
    _id: 'config_default',
    baselineConfig: { ...DEFAULT_BASELINE, updatedAt: new Date().toISOString() },
    webhookConfig: defaultWebhook,
    updatedAt: new Date(),
  };

  inMemoryStore.initialized = true;
  console.log('[MockData] Initialized', inMemoryStore.fingerprints.size, 'fingerprints,', inMemoryStore.reports.size, 'reports');
}
