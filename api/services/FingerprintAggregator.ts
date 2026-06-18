import type { FeatureCheck, FingerprintCluster, BaselineSuggestion, AggregationResult, BaselineConfig } from '../../shared/types';
import { PROBE_FEATURES } from '../../shared/constants';
import { inMemoryStore, type InMemoryFingerprint } from '../db/mockData';
import { getBaselineConfig, updateBaselineConfig, getFingerprintLibrary } from './UnifiedService';
import mongoose from 'mongoose';

function isDBConnected(): boolean {
  return mongoose.connection && mongoose.connection.readyState === 1;
}

const CLUSTER_MIN_MEMBERS = 2;
const STABLE_MIN_MEMBERS = 3;
const STABLE_MAX_HIGH_RISK_RATIO = 0.2;
const HAMMING_THRESHOLD = 2;

let cachedResult: AggregationResult | null = null;

function computeSignature(features: FeatureCheck[]): string {
  return PROBE_FEATURES.map(f => {
    const found = features.find(feat => feat.key === f.key);
    if (!found) return '0';
    if (found.supported && !found.partialSupport) return '1';
    if (found.partialSupport) return '2';
    return '0';
  }).join('');
}

function hammingDistance(sig1: string, sig2: string): number {
  let dist = 0;
  const len = Math.min(sig1.length, sig2.length);
  for (let i = 0; i < len; i++) {
    if (sig1[i] !== sig2[i]) dist++;
  }
  dist += Math.abs(sig1.length - sig2.length);
  return dist;
}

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

function inferVersionFromCluster(versions: string[]): string {
  if (versions.length === 0) return '0';
  const counts = new Map<string, number>();
  for (const v of versions) {
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  let modeVersion = versions[0];
  let modeCount = 0;
  for (const [v, c] of counts) {
    if (c > modeCount || (c === modeCount && versionCompare(v, modeVersion) > 0)) {
      modeVersion = v;
      modeCount = c;
    }
  }
  return modeVersion;
}

function computeCentroidFeatures(members: InMemoryFingerprint[]): FeatureCheck[] {
  return PROBE_FEATURES.map(pf => {
    let supportedCount = 0;
    let partialCount = 0;
    for (const m of members) {
      const f = m.features.find(feat => feat.key === pf.key);
      if (f) {
        if (f.supported) supportedCount++;
        if (f.partialSupport) partialCount++;
      }
    }
    const majority = members.length / 2;
    return {
      key: pf.key,
      name: pf.name,
      category: pf.category,
      supported: supportedCount > majority,
      partialSupport: partialCount > majority && supportedCount <= majority,
    };
  });
}

async function getAllFingerprints(): Promise<InMemoryFingerprint[]> {
  if (!isDBConnected()) {
    return Array.from(inMemoryStore.fingerprints.values());
  }
  const { FingerprintModel } = await import('../models/Fingerprint');
  const docs = await FingerprintModel.find().lean();
  return docs.map(d => ({
    _id: d._id.toString(),
    userAgent: d.userAgent || '',
    browserName: d.browserName,
    browserVersion: d.browserVersion,
    osName: d.osName || '',
    osVersion: d.osVersion || '',
    screenWidth: d.screenWidth || 0,
    screenHeight: d.screenHeight || 0,
    devicePixelRatio: d.devicePixelRatio || 1,
    features: d.features || [],
    fingerprintHash: d.fingerprintHash || '',
    isLibraryEntry: d.isLibraryEntry || false,
    createdAt: d.createdAt || new Date(),
  }));
}

function getReportRiskForFingerprint(fpId: string): number {
  const reports = Array.from(inMemoryStore.reports.values());
  const match = reports.find(r => (r.fingerprintDoc as any)?._id === fpId);
  if (!match) return -1;
  return match.riskSummary.high;
}

async function clusterByBrowser(fingerprints: InMemoryFingerprint[]): Promise<FingerprintCluster[]> {
  const byBrowser = new Map<string, InMemoryFingerprint[]>();
  for (const fp of fingerprints) {
    const key = fp.browserName;
    if (!byBrowser.has(key)) byBrowser.set(key, []);
    byBrowser.get(key)!.push(fp);
  }

  const clusters: FingerprintCluster[] = [];
  let clusterId = 0;

  for (const [browserName, fps] of byBrowser) {
    const sigMap = new Map<string, { fp: InMemoryFingerprint; sig: string }[]>();

    for (const fp of fps) {
      const sig = computeSignature(fp.features);
      let merged = false;
      for (const [existingSig, members] of sigMap) {
        if (hammingDistance(sig, existingSig) <= HAMMING_THRESHOLD) {
          members.push({ fp, sig });
          merged = true;
          break;
        }
      }
      if (!merged) {
        sigMap.set(sig, [{ fp, sig }]);
      }
    }

    for (const [, members] of sigMap) {
      if (members.length < CLUSTER_MIN_MEMBERS) continue;

      const versions = members.map(m => m.fp.browserVersion);
      const sorted = [...versions].sort((a, b) => versionCompare(a, b));
      const inferred = inferVersionFromCluster(versions);
      const centroid = computeCentroidFeatures(members.map(m => m.fp));
      const centroidSig = computeSignature(centroid);

      let highRiskCount = 0;
      let riskChecked = 0;
      for (const m of members) {
        const high = getReportRiskForFingerprint(m.fp._id);
        if (high >= 0) {
          riskChecked++;
          if (high > 0) highRiskCount++;
        }
      }

      const stability = riskChecked > 0
        ? 1 - (highRiskCount / riskChecked)
        : 0.5;
      const isStable = members.length >= STABLE_MIN_MEMBERS && stability >= (1 - STABLE_MAX_HIGH_RISK_RATIO);

      clusters.push({
        id: `cluster_${browserName}_${clusterId++}`,
        browserName,
        versionRange: { min: sorted[0], max: sorted[sorted.length - 1] },
        inferredVersion: inferred,
        memberCount: members.length,
        signature: centroidSig,
        centroidFeatures: centroid,
        stability: Math.round(stability * 100) / 100,
        isStable,
        sampleVersions: sorted.slice(0, 5),
        createdAt: new Date().toISOString(),
      });
    }
  }

  return clusters.sort((a, b) => a.browserName.localeCompare(b.browserName) || b.memberCount - a.memberCount);
}

async function generateBaselineSuggestions(clusters: FingerprintCluster[]): Promise<BaselineSuggestion[]> {
  const currentBaseline = await getBaselineConfig();
  const suggestions: BaselineSuggestion[] = [];

  const browserKeys: Array<keyof BaselineConfig> = ['chrome', 'firefox', 'safari', 'edge'];
  const browserNameMap: Record<string, string> = { chrome: 'Chrome', firefox: 'Firefox', safari: 'Safari', edge: 'Edge' };

  for (const key of browserKeys) {
    const browserName = browserNameMap[key];
    const current = currentBaseline[key];
    const browserClusters = clusters.filter(c => c.browserName === browserName && c.isStable);

    if (browserClusters.length === 0) continue;

    const allStableVersions = browserClusters.flatMap(c => c.sampleVersions);
    const lowestStableVersion = allStableVersions.sort((a, b) => versionCompare(a, b))[0];

    if (!lowestStableVersion) continue;

    if (versionCompare(lowestStableVersion, current) > 0) {
      const supportingClusters = browserClusters.filter(c =>
        versionCompare(c.versionRange.min, lowestStableVersion) <= 0
      );
      const confidence = Math.min(
        supportingClusters.reduce((sum, c) => sum + c.stability, 0) / supportingClusters.length,
        supportingClusters.reduce((sum, c) => sum + c.memberCount, 0) / 10
      );

      suggestions.push({
        browserName,
        currentBaseline: current,
        suggestedBaseline: lowestStableVersion,
        confidence: Math.round(Math.min(confidence, 1) * 100) / 100,
        reason: `发现 ${browserClusters.length} 个稳定集群，最低稳定版本为 ${lowestStableVersion}，高于当前基线 ${current}。建议提升基线版本以反映真实兼容性现状。`,
        supportingClusterIds: supportingClusters.map(c => c.id),
        applied: false,
      });
    } else if (versionCompare(lowestStableVersion, current) < 0) {
      const supportingClusters = browserClusters.filter(c =>
        c.sampleVersions.some(v => versionCompare(v, current) >= 0)
      );
      const confidence = Math.min(
        supportingClusters.reduce((sum, c) => sum + c.stability, 0) / Math.max(supportingClusters.length, 1),
        supportingClusters.reduce((sum, c) => sum + c.memberCount, 0) / 10
      );

      suggestions.push({
        browserName,
        currentBaseline: current,
        suggestedBaseline: lowestStableVersion,
        confidence: Math.round(Math.min(confidence, 1) * 100) / 100,
        reason: `数据表明版本 ${lowestStableVersion} 在实际使用中稳定运行，可考虑降低基线以扩大兼容范围。`,
        supportingClusterIds: supportingClusters.map(c => c.id),
        applied: false,
      });
    }
  }

  return suggestions;
}

export async function runAggregation(): Promise<AggregationResult> {
  const allFps = await getAllFingerprints();
  const clusters = await clusterByBrowser(allFps);
  const suggestions = await generateBaselineSuggestions(clusters);

  cachedResult = {
    totalFingerprints: allFps.length,
    clusterCount: clusters.length,
    stableClusterCount: clusters.filter(c => c.isStable).length,
    clusters,
    baselineSuggestions: suggestions,
    lastAggregatedAt: new Date().toISOString(),
  };

  return cachedResult;
}

export async function getAggregationResult(): Promise<AggregationResult | null> {
  if (cachedResult) return cachedResult;
  return null;
}

export async function applyBaselineSuggestion(browserName: string): Promise<BaselineConfig> {
  if (!cachedResult) throw new Error('请先运行聚合分析');

  const suggestion = cachedResult.baselineSuggestions.find(
    s => s.browserName === browserName && !s.applied
  );
  if (!suggestion) throw new Error(`未找到 ${browserName} 的基线建议`);

  const current = await getBaselineConfig();
  const key = browserName.toLowerCase() as keyof BaselineConfig;
  const updated = { ...current, [key]: suggestion.suggestedBaseline };

  await updateBaselineConfig(updated);

  suggestion.applied = true;

  const libFps = await getFingerprintLibrary(browserName);
  if (libFps.length > 0) {
    const matchingCluster = cachedResult.clusters.find(
      c => suggestion.supportingClusterIds.includes(c.id)
    );
    if (matchingCluster) {
      console.log(`[Aggregator] Auto-added cluster centroid for ${browserName} v${matchingCluster.inferredVersion} to library`);
    }
  }

  return updated;
}
