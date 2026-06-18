import type { BrowserFingerprint, CompatibilityRisk, FeatureCategory, RiskLevel, BaselineConfig, WebhookConfig, DetectionReport, OverviewStats } from '../../shared/types';
import { PROBE_FEATURES, DEFAULT_BASELINE, DEFAULT_WEBHOOK_CONFIG } from '../../shared/constants';
import { inMemoryStore, generateMockReport, type InMemoryReport, type InMemoryFingerprint } from '../db/mockData';
import mongoose from 'mongoose';

function isDBConnected(): boolean {
  return mongoose.connection && mongoose.connection.readyState === 1;
}

const FEATURE_FIX_SUGGESTIONS: Record<string, { fixSuggestion: string; mdnUrl: string }> = {
  'css-grid': { fixSuggestion: '使用 Flexbox 作为降级方案，或引入 CSS Grid polyfill', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout' },
  'css-flexbox': { fixSuggestion: '考虑使用 float 布局或 inline-block 作为降级方案', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout' },
  'css-custom-properties': { fixSuggestion: '使用 CSS 预处理器变量（SCSS/Less）或 PostCSS custom-properties 插件', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties' },
  'css-container-queries': { fixSuggestion: '使用媒体查询作为替代方案，或引入 container-query-polyfill', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_container_queries' },
  'css-has-selector': { fixSuggestion: '使用 JavaScript 添加类名替代 :has() 选择器逻辑', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/:has' },
  'css-nesting': { fixSuggestion: '使用 CSS 预处理器（SCSS/Less）处理嵌套语法', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_nesting' },
  'es-optional-chaining': { fixSuggestion: '添加 Babel 插件 @babel/plugin-proposal-optional-chaining 进行转译', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining' },
  'es-nullish-coalescing': { fixSuggestion: '添加 Babel 插件 @babel/plugin-proposal-nullish-coalescing-operator 进行转译', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing' },
  'es-async-await': { fixSuggestion: '使用 Promise.then() 链式调用替代，或引入 regenerator-runtime', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function' },
  'es-top-level-await': { fixSuggestion: '将代码包装在 async IIFE 中执行', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await' },
  'es-private-class-fields': { fixSuggestion: '使用 TypeScript private 关键字或下划线约定替代', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_properties' },
  'api-intersection-observer': { fixSuggestion: '引入 intersection-observer polyfill，或使用 scroll 事件监听替代', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API' },
  'api-resize-observer': { fixSuggestion: '引入 resize-observer-polyfill，或使用 window.resize 事件', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Resize_Observer_API' },
  'api-service-worker': { fixSuggestion: '检测到不支持时跳过 PWA 相关功能注册', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API' },
  'api-fetch': { fixSuggestion: '引入 whatwg-fetch polyfill 或使用 XMLHttpRequest 替代', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API' },
  'api-websocket': { fixSuggestion: '使用 HTTP 长轮询作为降级方案', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/WebSocket' },
  'api-indexeddb': { fixSuggestion: '使用 localStorage 或 IndexedDBShim polyfill', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API' },
  'api-webgl': { fixSuggestion: '提供 Canvas 2D 渲染作为降级方案', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API' },
  'api-clipboard': { fixSuggestion: '使用 document.execCommand("copy") 作为降级方案', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API' },
  'api-abort-controller': { fixSuggestion: '忽略请求取消功能或使用可取消的 Promise 包装', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController' },
  'api-customelements': { fixSuggestion: '引入 @webcomponents/custom-elements polyfill', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Custom_Elements_API' },
  'api-shadowdom': { fixSuggestion: '引入 @webcomponents/shadydom polyfill', mdnUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Shadow_DOM_API' },
};

function versionCompare(v1: string, v2: string): number {
  const parts1 = v1.split('.').map(Number);
  const parts2 = v2.split('.').map(Number);
  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const p1 = parts1[i] || 0;
    const p2 = parts2[i] || 0;
    if (p1 > p2) return 1;
    if (p1 < p2) return -1;
  }
  return 0;
}

function determineRiskLevel(
  category: FeatureCategory,
  baselineSupport: boolean,
  currentSupport: boolean,
  partialSupport: boolean
): RiskLevel {
  if (baselineSupport && !currentSupport) {
    if (category === 'webapi') return 'high';
    if (category === 'es') return 'high';
    return 'medium';
  }
  if (baselineSupport && partialSupport && !currentSupport) {
    return 'medium';
  }
  if (!baselineSupport && !currentSupport) {
    return 'low';
  }
  if (partialSupport && currentSupport) {
    return 'info';
  }
  return 'low';
}

export async function getBaselineConfig(): Promise<BaselineConfig> {
  if (!isDBConnected()) {
    return inMemoryStore.config?.baselineConfig || { ...DEFAULT_BASELINE };
  }
  const { ConfigModel } = await import('../models/Config');
  let config = await ConfigModel.findOne();
  if (!config) {
    config = await ConfigModel.create({
      baselineConfig: { ...DEFAULT_BASELINE, updatedAt: new Date().toISOString() },
      webhookConfig: { ...DEFAULT_WEBHOOK_CONFIG },
      updatedAt: new Date(),
    });
  }
  return config.baselineConfig;
}

export async function updateBaselineConfig(baseline: Omit<BaselineConfig, 'updatedAt'>): Promise<BaselineConfig> {
  const updated: BaselineConfig = { ...baseline, updatedAt: new Date().toISOString() };
  if (!isDBConnected()) {
    if (inMemoryStore.config) {
      inMemoryStore.config.baselineConfig = updated;
      inMemoryStore.config.updatedAt = new Date();
    }
    return updated;
  }
  const { ConfigModel } = await import('../models/Config');
  let config = await ConfigModel.findOne();
  if (!config) {
    config = new ConfigModel();
  }
  config.baselineConfig = updated;
  config.updatedAt = new Date();
  await config.save();
  return config.baselineConfig;
}

export async function getWebhookConfig(): Promise<WebhookConfig> {
  if (!isDBConnected()) {
    return inMemoryStore.config?.webhookConfig || { ...DEFAULT_WEBHOOK_CONFIG };
  }
  const { ConfigModel } = await import('../models/Config');
  let config = await ConfigModel.findOne();
  if (!config) {
    config = await ConfigModel.create({
      baselineConfig: { ...DEFAULT_BASELINE, updatedAt: new Date().toISOString() },
      webhookConfig: { ...DEFAULT_WEBHOOK_CONFIG },
      updatedAt: new Date(),
    });
  }
  return config.webhookConfig;
}

export async function updateWebhookConfig(webhookConfig: WebhookConfig): Promise<WebhookConfig> {
  if (!isDBConnected()) {
    if (inMemoryStore.config) {
      inMemoryStore.config.webhookConfig = webhookConfig;
      inMemoryStore.config.updatedAt = new Date();
    }
    return webhookConfig;
  }
  const { ConfigModel } = await import('../models/Config');
  let config = await ConfigModel.findOne();
  if (!config) config = new ConfigModel();
  config.webhookConfig = webhookConfig;
  config.updatedAt = new Date();
  await config.save();
  return config.webhookConfig;
}

export async function saveFingerprint(fingerprint: BrowserFingerprint, isLibraryEntry = false) {
  if (!isDBConnected()) {
    const existing = Array.from(inMemoryStore.fingerprints.values()).find(f => f.fingerprintHash === fingerprint.fingerprintHash);
    if (existing) return existing;
    const doc = {
      ...fingerprint,
      _id: 'fp_' + Date.now(),
      isLibraryEntry,
      createdAt: new Date(),
    };
    inMemoryStore.fingerprints.set(doc._id, doc);
    return doc;
  }
  const { FingerprintModel } = await import('../models/Fingerprint');
  const existing = await FingerprintModel.findOne({ fingerprintHash: fingerprint.fingerprintHash });
  if (existing) return existing;
  return FingerprintModel.create({ ...fingerprint, isLibraryEntry, createdAt: new Date() });
}

export async function getFingerprintLibrary(browserName?: string) {
  if (!isDBConnected()) {
    return Array.from(inMemoryStore.fingerprints.values())
      .filter(f => f.isLibraryEntry && (!browserName || f.browserName === browserName))
      .sort((a, b) => a.browserName.localeCompare(b.browserName) || versionCompare(b.browserVersion, a.browserVersion));
  }
  const { FingerprintModel } = await import('../models/Fingerprint');
  const query: any = { isLibraryEntry: true };
  if (browserName) query.browserName = browserName;
  return FingerprintModel.find(query).sort({ browserName: 1, browserVersion: -1 });
}

export async function compareWithBaseline(currentFeatures: BrowserFingerprint['features'], browserName: string, browserVersion: string): Promise<CompatibilityRisk[]> {
  const baselineConfig = await getBaselineConfig();
  const baselineVersion = baselineConfig[browserName.toLowerCase() as keyof BaselineConfig] || '0';
  const currentFeatureMap = new Map(currentFeatures.map(f => [f.key, f]));
  const risks: CompatibilityRisk[] = [];

  const libFps = await getFingerprintLibrary(browserName);
  let baselineFeatureMap: Map<string, { supported: boolean; partialSupport?: boolean }> = new Map();
  if (libFps.length > 0) {
    const baselineFp = libFps.find(fp => versionCompare(fp.browserVersion, baselineVersion) <= 0)
      || libFps[libFps.length - 1];
    (baselineFp.features || []).forEach((f: any) => {
      baselineFeatureMap.set(f.key, { supported: f.supported, partialSupport: f.partialSupport });
    });
  }

  for (const feature of PROBE_FEATURES) {
    const current = currentFeatureMap.get(feature.key);
    if (!current) continue;
    const baselineFeat = baselineFeatureMap.get(feature.key);
    const baselineSupport = baselineFeat ? baselineFeat.supported : true;
    if (!current.supported || current.partialSupport) {
      const riskLevel = determineRiskLevel(feature.category, baselineSupport, current.supported, current.partialSupport || false);
      const extraInfo = FEATURE_FIX_SUGGESTIONS[feature.key] || {};
      risks.push({
        featureKey: feature.key,
        featureName: feature.name,
        category: feature.category,
        riskLevel,
        description: current.partialSupport ? `${feature.name} 在当前浏览器中存在部分支持问题` : `${feature.name} 在当前浏览器中不被支持`,
        baselineSupport,
        currentSupport: current.supported,
        affectedBrowsers: [`${browserName} ${browserVersion}`],
        ...extraInfo,
      });
    }
  }
  return risks;
}

export async function generateReport(
  fingerprint: BrowserFingerprint,
  projectName: string,
  pageUrl: string
): Promise<DetectionReport> {
  const savedFingerprint = await saveFingerprint(fingerprint);
  const baselineConfig = await getBaselineConfig();
  const risks = await compareWithBaseline(fingerprint.features, fingerprint.browserName, fingerprint.browserVersion);
  const totalFeatures = fingerprint.features.length;
  const supportedCount = fingerprint.features.filter(f => f.supported && !f.partialSupport).length;
  const partialCount = fingerprint.features.filter(f => f.supported && f.partialSupport).length;
  const unsupportedCount = fingerprint.features.filter(f => !f.supported).length;
  const riskSummary = {
    high: risks.filter(r => r.riskLevel === 'high').length,
    medium: risks.filter(r => r.riskLevel === 'medium').length,
    low: risks.filter(r => r.riskLevel === 'low').length,
    info: risks.filter(r => r.riskLevel === 'info').length,
  };
  const browserKey = fingerprint.browserName.toLowerCase() as keyof BaselineConfig;
  const baselineVersion = baselineConfig[browserKey] || 'N/A';
  const fpId = (savedFingerprint as any)._id?.toString() || 'in-memory';

  const reportData: DetectionReport = {
    id: fpId + '_' + Date.now(),
    projectName,
    pageUrl,
    fingerprint: {
      ...fingerprint,
      id: fpId,
      createdAt: new Date().toISOString(),
    },
    baselineVersion,
    risks,
    totalFeatures,
    supportedCount,
    partialCount,
    unsupportedCount,
    riskSummary,
    createdAt: new Date().toISOString(),
  };

  if (!isDBConnected()) {
    const mockRpt = generateMockReport(projectName, pageUrl, fingerprint.browserName, fingerprint.browserVersion, 0);
    Object.assign(mockRpt, reportData, { _id: 'rpt_' + Date.now(), fingerprintDoc: savedFingerprint as any });
    inMemoryStore.reports.set(mockRpt._id, mockRpt);
  } else {
    const { ReportModel } = await import('../models/Report');
    const doc = await ReportModel.create({
      projectName,
      pageUrl,
      fingerprint: fpId,
      baselineVersion,
      risks,
      totalFeatures,
      supportedCount,
      partialCount,
      unsupportedCount,
      riskSummary,
      createdAt: new Date(),
    });
    reportData.id = doc._id.toString();
  }

  try {
    await notifyReport(reportData);
  } catch (e) {
    console.error('[Webhook] Notification failed:', e);
  }

  return reportData;
}

export async function getReports(page = 1, pageSize = 20, projectName?: string) {
  const skip = (page - 1) * pageSize;

  if (!isDBConnected()) {
    let all = Array.from(inMemoryStore.reports.values())
      .filter(r => !projectName || r.projectName === projectName)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
    const total = all.length;
    const paginated = all.slice(skip, skip + pageSize).map(doc => ({
      id: doc._id,
      projectName: doc.projectName,
      pageUrl: doc.pageUrl,
      browserName: doc.fingerprintDoc?.browserName || doc.fingerprint?.browserName,
      browserVersion: doc.fingerprintDoc?.browserVersion || doc.fingerprint?.browserVersion,
      osName: doc.fingerprintDoc?.osName || doc.fingerprint?.osName,
      riskSummary: doc.riskSummary,
      totalFeatures: doc.totalFeatures,
      supportedCount: doc.supportedCount,
      unsupportedCount: doc.unsupportedCount,
      createdAt: doc.createdAt,
    }));
    return { reports: paginated, total, page, pageSize };
  }

  const { ReportModel } = await import('../models/Report');
  const query: any = {};
  if (projectName) query.projectName = projectName;
  const [docs, total] = await Promise.all([
    ReportModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(pageSize).populate('fingerprint'),
    ReportModel.countDocuments(query),
  ]);
  const reports = docs.map(doc => {
    const fp = doc.fingerprint as any;
    return {
      id: doc._id.toString(),
      projectName: doc.projectName,
      pageUrl: doc.pageUrl,
      browserName: fp?.browserName,
      browserVersion: fp?.browserVersion,
      osName: fp?.osName,
      riskSummary: doc.riskSummary,
      totalFeatures: doc.totalFeatures,
      supportedCount: doc.supportedCount,
      unsupportedCount: doc.unsupportedCount,
      createdAt: doc.createdAt.toISOString(),
    };
  });
  return { reports, total, page, pageSize };
}

export async function getReportById(id: string): Promise<DetectionReport | null> {
  if (!isDBConnected()) {
    const doc = inMemoryStore.reports.get(id);
    if (!doc) return null;
    const fp = doc.fingerprintDoc;
    return {
      id: doc._id,
      projectName: doc.projectName,
      pageUrl: doc.pageUrl,
      fingerprint: {
        id: fp?._id,
        userAgent: fp?.userAgent || '',
        browserName: fp?.browserName || '',
        browserVersion: fp?.browserVersion || '',
        osName: fp?.osName || '',
        osVersion: fp?.osVersion || '',
        screenWidth: fp?.screenWidth || 0,
        screenHeight: fp?.screenHeight || 0,
        devicePixelRatio: fp?.devicePixelRatio || 1,
        features: fp?.features || [],
        fingerprintHash: fp?.fingerprintHash || '',
        createdAt: fp?.createdAt?.toISOString(),
      },
      baselineVersion: doc.baselineVersion,
      risks: doc.risks,
      totalFeatures: doc.totalFeatures,
      supportedCount: doc.supportedCount,
      partialCount: doc.partialCount,
      unsupportedCount: doc.unsupportedCount,
      riskSummary: doc.riskSummary,
      createdAt: doc.createdAt,
    };
  }
  const { ReportModel } = await import('../models/Report');
  const doc = await ReportModel.findById(id).populate('fingerprint');
  if (!doc) return null;
  const fp = doc.fingerprint as any;
  return {
    id: doc._id.toString(),
    projectName: doc.projectName,
    pageUrl: doc.pageUrl,
    fingerprint: {
      id: fp?._id?.toString(),
      userAgent: fp?.userAgent,
      browserName: fp?.browserName,
      browserVersion: fp?.browserVersion,
      osName: fp?.osName,
      osVersion: fp?.osVersion,
      screenWidth: fp?.screenWidth,
      screenHeight: fp?.screenHeight,
      devicePixelRatio: fp?.devicePixelRatio,
      features: fp?.features || [],
      fingerprintHash: fp?.fingerprintHash,
      createdAt: fp?.createdAt?.toISOString(),
    },
    baselineVersion: doc.baselineVersion,
    risks: doc.risks as CompatibilityRisk[],
    totalFeatures: doc.totalFeatures,
    supportedCount: doc.supportedCount,
    partialCount: doc.partialCount,
    unsupportedCount: doc.unsupportedCount,
    riskSummary: doc.riskSummary,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function getOverviewStats(): Promise<OverviewStats> {
  if (!isDBConnected()) {
    const all = Array.from(inMemoryStore.reports.values());
    let highRisks = 0, mediumRisks = 0, lowRisks = 0;
    let cssCount = 0, esCount = 0, webapiCount = 0;
    const browserSet = new Set<string>();
    for (const doc of all) {
      highRisks += doc.riskSummary.high;
      mediumRisks += doc.riskSummary.medium;
      lowRisks += doc.riskSummary.low;
      const fp = doc.fingerprintDoc;
      if (fp?.browserName && fp?.browserVersion) {
        browserSet.add(`${fp.browserName} ${fp.browserVersion}`);
      }
      for (const risk of doc.risks) {
        if (risk.category === 'css') cssCount++;
        else if (risk.category === 'es') esCount++;
        else webapiCount++;
      }
    }
    const trendMap = new Map<string, { total: number; high: number; medium: number; low: number }>();
    for (const doc of all) {
      const date = new Date(doc.createdAt!).toISOString().slice(0, 10);
      if (!trendMap.has(date)) trendMap.set(date, { total: 0, high: 0, medium: 0, low: 0 });
      const entry = trendMap.get(date)!;
      entry.total++;
      entry.high += doc.riskSummary.high;
      entry.medium += doc.riskSummary.medium;
      entry.low += doc.riskSummary.low;
    }
    const trendData = Array.from(trendMap.entries()).sort(([a], [b]) => a.localeCompare(b)).slice(-30).map(([date, data]) => ({ date, ...data }));
    const recent = all
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())
      .slice(0, 10)
      .map(doc => {
        const fp = doc.fingerprintDoc;
        return {
          id: doc._id,
          projectName: doc.projectName,
          pageUrl: doc.pageUrl,
          fingerprint: {
            browserName: fp?.browserName,
            browserVersion: fp?.browserVersion,
            osName: fp?.osName,
          } as any,
          baselineVersion: doc.baselineVersion,
          risks: doc.risks,
          totalFeatures: doc.totalFeatures,
          supportedCount: doc.supportedCount,
          partialCount: doc.partialCount,
          unsupportedCount: doc.unsupportedCount,
          riskSummary: doc.riskSummary,
          createdAt: doc.createdAt,
        } as DetectionReport;
      });
    return {
      totalReports: all.length,
      totalRisks: highRisks + mediumRisks + lowRisks,
      highRisks,
      mediumRisks,
      lowRisks,
      uniqueBrowsers: browserSet.size,
      recentReports: recent,
      categoryDistribution: { css: cssCount, es: esCount, webapi: webapiCount },
      trendData,
    };
  }

  const { ReportModel } = await import('../models/Report');
  const [totalReports, recentDocs, allDocs] = await Promise.all([
    ReportModel.countDocuments(),
    ReportModel.find().sort({ createdAt: -1 }).limit(10).populate('fingerprint'),
    ReportModel.find().sort({ createdAt: 1 }).populate('fingerprint'),
  ]);
  const recentReports = recentDocs.map(doc => {
    const fp = doc.fingerprint as any;
    return {
      id: doc._id.toString(),
      projectName: doc.projectName,
      pageUrl: doc.pageUrl,
      fingerprint: { browserName: fp?.browserName, browserVersion: fp?.browserVersion, osName: fp?.osName } as any,
      baselineVersion: doc.baselineVersion,
      risks: doc.risks as CompatibilityRisk[],
      totalFeatures: doc.totalFeatures,
      supportedCount: doc.supportedCount,
      partialCount: doc.partialCount,
      unsupportedCount: doc.unsupportedCount,
      riskSummary: doc.riskSummary,
      createdAt: doc.createdAt.toISOString(),
    } as DetectionReport;
  });
  let highRisks = 0, mediumRisks = 0, lowRisks = 0;
  let cssCount = 0, esCount = 0, webapiCount = 0;
  const browserSet = new Set<string>();
  for (const doc of allDocs) {
    highRisks += doc.riskSummary.high;
    mediumRisks += doc.riskSummary.medium;
    lowRisks += doc.riskSummary.low;
    const fp = doc.fingerprint as any;
    if (fp?.browserName && fp?.browserVersion) browserSet.add(`${fp.browserName} ${fp.browserVersion}`);
    for (const risk of doc.risks as CompatibilityRisk[]) {
      if (risk.category === 'css') cssCount++;
      else if (risk.category === 'es') esCount++;
      else webapiCount++;
    }
  }
  const trendMap = new Map<string, { total: number; high: number; medium: number; low: number }>();
  for (const doc of allDocs) {
    const date = doc.createdAt.toISOString().slice(0, 10);
    if (!trendMap.has(date)) trendMap.set(date, { total: 0, high: 0, medium: 0, low: 0 });
    const entry = trendMap.get(date)!;
    entry.total++;
    entry.high += doc.riskSummary.high;
    entry.medium += doc.riskSummary.medium;
    entry.low += doc.riskSummary.low;
  }
  const trendData = Array.from(trendMap.entries()).sort(([a], [b]) => a.localeCompare(b)).slice(-30).map(([date, data]) => ({ date, ...data }));
  return {
    totalReports,
    totalRisks: highRisks + mediumRisks + lowRisks,
    highRisks,
    mediumRisks,
    lowRisks,
    uniqueBrowsers: browserSet.size,
    recentReports,
    categoryDistribution: { css: cssCount, es: esCount, webapi: webapiCount },
    trendData,
  };
}

export async function sendTestWebhook(webhookUrl: string): Promise<boolean> {
  if (!webhookUrl) return false;
  try {
    const message = {
      msg_type: 'interactive',
      card: {
        header: {
          title: { tag: 'plain_text', content: '✅ 浏览器兼容性预警平台 - 测试消息' },
          template: 'green',
        },
        elements: [{
          tag: 'div',
          text: { tag: 'lark_md', content: '这是一条来自 BrowserCompass 平台的测试消息。\n\nWebhook 配置已生效，后续检测报告将自动推送到此群。' },
        }],
      },
    };
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    });
    return response.ok;
  } catch (error) {
    console.error('[Feishu Webhook] Test send failed:', error);
    return false;
  }
}

export async function notifyReport(report: DetectionReport): Promise<boolean> {
  const config = await getWebhookConfig();
  if (!config.enabled || !config.feishuWebhookUrl) return false;
  const hasTriggeredRisk = report.risks.some(r => config.triggerOnRiskLevels.includes(r.riskLevel));
  if (!hasTriggeredRisk) return false;

  const { fingerprint, riskSummary, risks, pageUrl, projectName, createdAt } = report;
  const labels: Record<RiskLevel, string> = { high: '高风险', medium: '中风险', low: '低风险', info: '提示' };
  const topRisks = risks.filter(r => r.riskLevel === 'high' || r.riskLevel === 'medium').slice(5);

  const elements: any[] = [
    {
      tag: 'div',
      text: { tag: 'lark_md', content: `**项目**: ${projectName}\n**页面**: ${pageUrl}\n**浏览器**: ${fingerprint.browserName} ${fingerprint.browserVersion} (${fingerprint.osName})` },
    },
    {
      tag: 'div',
      text: { tag: 'lark_md', content: `**风险概览**:\n🔴 高风险: ${riskSummary.high} | 🟠 中风险: ${riskSummary.medium} | 🔵 低风险: ${riskSummary.low} | ℹ️ 提示: ${riskSummary.info}` },
    },
  ];
  if (topRisks.length > 0) {
    elements.push({
      tag: 'div',
      text: { tag: 'lark_md', content: `**主要风险项**:\n${topRisks.map(r => `- [${labels[r.riskLevel]}] ${r.featureName}: ${r.description}`).join('\n')}` },
    });
  }
  elements.push({
    tag: 'div',
    text: { tag: 'lark_md', content: `检测时间: ${new Date(createdAt).toLocaleString('zh-CN')}` },
  });

  const message = {
    msg_type: 'interactive',
    card: {
      header: {
        title: { tag: 'plain_text', content: `⚠️ 浏览器兼容性预警 - ${fingerprint.browserName} ${fingerprint.browserVersion}` },
        template: riskSummary.high > 0 ? 'red' : riskSummary.medium > 0 ? 'orange' : 'blue',
      },
      elements,
    },
  };

  try {
    const response = await fetch(config.feishuWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    });
    return response.ok;
  } catch (error) {
    console.error('[Feishu Webhook] Send failed:', error);
    return false;
  }
}

export function getProbeFeatures() {
  return PROBE_FEATURES;
}

export function generateProbeScript(): string {
  const checks: Record<string, { category: string; name: string }> = {};
  for (const f of PROBE_FEATURES) checks[f.key] = { category: f.category, name: f.name };

  const caseStatements = PROBE_FEATURES.map(f => {
    const code = getCheckSnippet(f.key);
    return `          case '${f.key}': ${code} break;`;
  }).join('\n');

  return `(function(){'use strict';
var CONFIG={endpoint:(window.location.origin||'')+'/api/fingerprint/upload',projectName:'default'};
var CHECKS=${JSON.stringify(checks)};
function detectBrowser(){var ua=navigator.userAgent,name='Unknown',version='0';
if(/Edg\\/(\\d+)/.test(ua)){name='Edge';version=RegExp.$1;}
else if(/OPR\\/(\\d+)/.test(ua)||/Opera\\/(\\d+)/.test(ua)){name='Opera';version=RegExp.$1;}
else if(/Chrome\\/(\\d+)/.test(ua)){name='Chrome';version=RegExp.$1;}
else if(/Firefox\\/(\\d+)/.test(ua)){name='Firefox';version=RegExp.$1;}
else if(/Version\\/(\\d+).*Safari/.test(ua)){name='Safari';version=RegExp.$1;}
var osName='Unknown',osVersion='0';
if(/Windows NT ([\\d.]+)/.test(ua)){osName='Windows';osVersion=RegExp.$1;}
else if(/Mac OS X ([\\d_]+)/.test(ua)){osName='macOS';osVersion=RegExp.$1.replace(/_/g,'.');}
else if(/Android ([\\d.]+)/.test(ua)){osName='Android';osVersion=RegExp.$1;}
else if(/iPhone OS ([\\d_]+)/.test(ua)||/iPad.*OS ([\\d_]+)/.test(ua)){osName='iOS';osVersion=RegExp.$1.replace(/_/g,'.');}
return{userAgent:ua,browserName:name,browserVersion:version,osName:osName,osVersion:osVersion};}
function checkCssProperty(prop){var el=document.createElement('div');var c=prop.replace(/-([a-z])/g,function(g){return g[1].toUpperCase();});return c in el.style;}
function checkCssSupports(prop,val){try{return window.CSS&&CSS.supports(prop,val);}catch(e){return false;}}
function checkSelector(sel){try{document.querySelector(sel);return true;}catch(e){return false;}}
function runChecks(){var features=[],errors={};
for(var key in CHECKS){if(!CHECKS.hasOwnProperty(key))continue;
var cfg=CHECKS[key],supported=false,partial=false;
try{switch(key){
${caseStatements}
default:supported=false;}}catch(e){supported=false;errors[key]=String(e);}
features.push({key:key,name:cfg.name,category:cfg.category,supported:supported,partialSupport:partial,notes:errors[key]});}
return features;}
function genHash(features){var sorted=features.slice().sort(function(a,b){return a.key.localeCompare(b.key);});
var sig=sorted.map(function(f){return f.key+':'+(f.supported?'1':'0')+(f.partialSupport?'p':'');}).join('|');
var hash=0;for(var i=0;i<sig.length;i++){var chr=sig.charCodeAt(i);hash=((hash<<5)-hash)+chr;hash|=0;}
return'fp_'+Math.abs(hash).toString(16)+'_'+sig.length.toString(16);}
function collectAndUpload(){try{
var browser=detectBrowser();var features=runChecks();var hash=genHash(features);
var fingerprint={userAgent:browser.userAgent,browserName:browser.browserName,browserVersion:browser.browserVersion,osName:browser.osName,osVersion:browser.osVersion,screenWidth:screen.width,screenHeight:screen.height,devicePixelRatio:window.devicePixelRatio||1,features:features,fingerprintHash:hash,createdAt:new Date().toISOString()};
var payload={fingerprint:fingerprint,projectName:CONFIG.projectName,pageUrl:window.location.href};
if(navigator.sendBeacon){var blob=new Blob([JSON.stringify(payload)],{type:'application/json'});navigator.sendBeacon(CONFIG.endpoint,blob);}
else if(window.fetch){fetch(CONFIG.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(function(){});}
window.__BROWSER_FINGERPRINT__=fingerprint;
window.dispatchEvent(new CustomEvent('fingerprint-ready',{detail:fingerprint}));
}catch(e){console.error('[BrowserCompass] Probe error:',e);}}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',collectAndUpload);}else{setTimeout(collectAndUpload,0);}
})();`;
}

function getCheckSnippet(key: string): string {
  switch (key) {
    case 'css-grid': return "supported = checkCssProperty('grid-template-columns');";
    case 'css-flexbox': return "supported = checkCssProperty('flex-direction');";
    case 'css-custom-properties': return "supported = checkCssSupports('--a','0');";
    case 'css-container-queries': return "supported = checkCssSupports('container-type','inline-size');";
    case 'css-aspect-ratio': return "supported = checkCssProperty('aspect-ratio');";
    case 'css-backdrop-filter': return "supported = checkCssProperty('backdrop-filter') || checkCssProperty('-webkit-backdrop-filter');";
    case 'css-clamp': return "supported = checkCssSupports('width','clamp(1px,1em,10px)');";
    case 'css-logical-properties': return "supported = checkCssProperty('margin-inline-start');";
    case 'css-nesting': return "supported = checkCssSupports('selector(&)');";
    case 'css-scroll-snap': return "supported = checkCssProperty('scroll-snap-type');";
    case 'css-subgrid': return "supported = checkCssSupports('grid-template-columns','subgrid');";
    case 'css-has-selector': return "supported = checkCssSupports('selector(:has(*))');";
    case 'css-view-transitions': return "supported = typeof document.startViewTransition === 'function';";
    case 'es-arrow-functions': return "try{eval('(x=>x)');supported=true;}catch(e){supported=false;}";
    case 'es-classes': return "try{eval('class A {}');supported=true;}catch(e){supported=false;}";
    case 'es-template-literals': return "try{eval('`a`');supported=true;}catch(e){supported=false;}";
    case 'es-destructuring': return "try{eval('var {a}={a:1}');supported=true;}catch(e){supported=false;}";
    case 'es-spread-rest': return "try{eval('var a=[...[1,2]]');supported=true;}catch(e){supported=false;}";
    case 'es-promise': return "supported = typeof Promise !== 'undefined';";
    case 'es-async-await': return "try{eval('async function a(){}');supported=true;}catch(e){supported=false;}";
    case 'es-optional-chaining': return "try{eval('var a={}?.b');supported=true;}catch(e){supported=false;}";
    case 'es-nullish-coalescing': return "try{eval('var a=null??1');supported=true;}catch(e){supported=false;}";
    case 'es-bigint': return "supported = typeof BigInt !== 'undefined';";
    case 'es-top-level-await': return "supported = true; partial = true;";
    case 'es-private-class-fields': return "try{eval('class A { #a=1 }');supported=true;}catch(e){supported=false;}";
    case 'es-array-at': return "supported = typeof Array.prototype.at === 'function';";
    case 'es-object-has-own': return "supported = typeof Object.hasOwn === 'function';";
    case 'api-fetch': return "supported = typeof fetch === 'function';";
    case 'api-intersection-observer': return "supported = typeof IntersectionObserver !== 'undefined';";
    case 'api-resize-observer': return "supported = typeof ResizeObserver !== 'undefined';";
    case 'api-mutation-observer': return "supported = typeof MutationObserver !== 'undefined';";
    case 'api-web-workers': return "supported = typeof Worker !== 'undefined';";
    case 'api-service-worker': return "supported = 'serviceWorker' in navigator;";
    case 'api-indexeddb': return "supported = 'indexedDB' in window;";
    case 'api-websocket': return "supported = typeof WebSocket !== 'undefined';";
    case 'api-webassembly': return "supported = typeof WebAssembly !== 'undefined';";
    case 'api-clipboard': return "supported = 'clipboard' in navigator;";
    case 'api-geolocation': return "supported = 'geolocation' in navigator;";
    case 'api-notification': return "supported = typeof Notification !== 'undefined';";
    case 'api-vibration': return "supported = 'vibrate' in navigator;";
    case 'api-battery': return "supported = 'getBattery' in navigator;";
    case 'api-webgl': return "try{var c=document.createElement('canvas');supported=!!(c.getContext('webgl')||c.getContext('experimental-webgl'));}catch(e){supported=false;}";
    case 'api-webgl2': return "try{var c=document.createElement('canvas');supported=!!c.getContext('webgl2');}catch(e){supported=false;}";
    case 'api-webrtc': return "supported = typeof RTCPeerConnection !== 'undefined' || typeof webkitRTCPeerConnection !== 'undefined';";
    case 'api-web-share': return "supported = 'share' in navigator;";
    case 'api-page-visibility': return "supported = 'hidden' in document || 'visibilityState' in document;";
    case 'api-fullscreen': return "supported = 'requestFullscreen' in document.documentElement || 'webkitRequestFullscreen' in document.documentElement;";
    case 'api-online-status': return "supported = typeof navigator.onLine !== 'undefined';";
    case 'api-localstorage': return "try{var t='__t__';localStorage.setItem(t,t);localStorage.removeItem(t);supported=true;}catch(e){supported=false;}";
    case 'api-sessionstorage': return "try{var t='__t__';sessionStorage.setItem(t,t);sessionStorage.removeItem(t);supported=true;}catch(e){supported=false;}";
    case 'api-history': return "supported = !!(window.history && typeof history.pushState === 'function');";
    case 'api-formdata': return "supported = typeof FormData !== 'undefined';";
    case 'api-blob': return "supported = typeof Blob !== 'undefined';";
    case 'api-abort-controller': return "supported = typeof AbortController !== 'undefined';";
    case 'api-text-encoder': return "supported = typeof TextEncoder !== 'undefined' && typeof TextDecoder !== 'undefined';";
    case 'api-url': return "supported = typeof URL !== 'undefined';";
    case 'api-urlsearchparams': return "supported = typeof URLSearchParams !== 'undefined';";
    case 'api-requestidlecallback': return "supported = typeof requestIdleCallback === 'function';";
    case 'api-customelements': return "supported = 'customElements' in window;";
    case 'api-shadowdom': return "supported = 'attachShadow' in Element.prototype;";
    default: return "supported = false;";
  }
}
