export type FeatureCategory = 'css' | 'es' | 'webapi';

export type RiskLevel = 'high' | 'medium' | 'low' | 'info';

export interface FeatureCheck {
  key: string;
  name: string;
  category: FeatureCategory;
  supported: boolean;
  partialSupport?: boolean;
  notes?: string;
}

export interface BrowserFingerprint {
  id?: string;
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
  createdAt?: string;
}

export interface CompatibilityRisk {
  featureKey: string;
  featureName: string;
  category: FeatureCategory;
  riskLevel: RiskLevel;
  description: string;
  baselineSupport: boolean;
  currentSupport: boolean;
  affectedBrowsers: string[];
  fixSuggestion?: string;
  mdnUrl?: string;
}

export interface DetectionReport {
  id?: string;
  projectName: string;
  pageUrl: string;
  fingerprint: BrowserFingerprint;
  baselineVersion: string;
  risks: CompatibilityRisk[];
  totalFeatures: number;
  supportedCount: number;
  partialCount: number;
  unsupportedCount: number;
  riskSummary: {
    high: number;
    medium: number;
    low: number;
    info: number;
  };
  createdAt?: string;
}

export interface BaselineConfig {
  chrome: string;
  firefox: string;
  safari: string;
  edge: string;
  updatedAt?: string;
}

export interface WebhookConfig {
  enabled: boolean;
  feishuWebhookUrl: string;
  triggerOnRiskLevels: RiskLevel[];
  notifyChannel: string;
}

export interface ProbeFeatureConfig {
  key: string;
  name: string;
  category: FeatureCategory;
  enabled: boolean;
  description: string;
}

export interface OverviewStats {
  totalReports: number;
  totalRisks: number;
  highRisks: number;
  mediumRisks: number;
  lowRisks: number;
  uniqueBrowsers: number;
  recentReports: DetectionReport[];
  categoryDistribution: {
    css: number;
    es: number;
    webapi: number;
  };
  trendData: Array<{
    date: string;
    total: number;
    high: number;
    medium: number;
    low: number;
  }>;
}

export interface FingerprintCluster {
  id: string;
  browserName: string;
  versionRange: { min: string; max: string };
  inferredVersion: string;
  memberCount: number;
  signature: string;
  centroidFeatures: FeatureCheck[];
  stability: number;
  isStable: boolean;
  sampleVersions: string[];
  createdAt: string;
}

export interface BaselineSuggestion {
  browserName: string;
  currentBaseline: string;
  suggestedBaseline: string;
  confidence: number;
  reason: string;
  supportingClusterIds: string[];
  applied: boolean;
}

export interface AggregationResult {
  totalFingerprints: number;
  clusterCount: number;
  stableClusterCount: number;
  clusters: FingerprintCluster[];
  baselineSuggestions: BaselineSuggestion[];
  lastAggregatedAt: string;
}
