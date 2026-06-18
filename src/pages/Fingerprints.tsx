import { useEffect, useState } from 'react';
import { Fingerprint, Save, Plus, Check, Brain, Layers, Sparkles, Zap, ArrowRight, Shield } from 'lucide-react';
import { api } from '@/lib/api';
import type { BaselineConfig, AggregationResult, BaselineSuggestion, FingerprintCluster } from '../../shared/types';
import { DEFAULT_BASELINE } from '../../shared/constants';
import { getBrowserColor } from '@/components/RiskChip';

interface FingerprintDoc {
  _id: string;
  browserName: string;
  browserVersion: string;
  osName: string;
  features: any[];
}

const BROWSERS = ['Chrome', 'Firefox', 'Safari', 'Edge'];

export default function Fingerprints() {
  const [library, setLibrary] = useState<FingerprintDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'library' | 'clusters'>('library');
  const [baseline, setBaseline] = useState<BaselineConfig>({ ...DEFAULT_BASELINE });
  const [baselineLoading, setBaselineLoading] = useState(false);
  const [savedTip, setSavedTip] = useState(false);

  const [aggResult, setAggResult] = useState<AggregationResult | null>(null);
  const [aggRunning, setAggRunning] = useState(false);
  const [expandedCluster, setExpandedCluster] = useState<string | null>(null);
  const [appliedSuggestion, setAppliedSuggestion] = useState<string | null>(null);

  useEffect(() => {
    api.getFingerprintLibrary().then((fps) => {
      setLibrary(fps as any);
      setLoading(false);
    });
    api.getBaselineConfig().then((cfg) => setBaseline(cfg));
    api.getAggregationResult().then((r) => {
      if (r) setAggResult(r);
    });
  }, []);

  const filtered = filter === 'all' ? library : library.filter((f) => f.browserName === filter);

  const grouped = BROWSERS.map((name) => ({
    name,
    items: filtered.filter((f) => f.browserName === name).sort((a, b) => Number(b.browserVersion) - Number(a.browserVersion)),
  })).filter((g) => g.items.length > 0);

  const handleSaveBaseline = async () => {
    setBaselineLoading(true);
    try {
      await api.updateBaselineConfig(baseline);
      setSavedTip(true);
      setTimeout(() => setSavedTip(false), 2000);
    } finally {
      setBaselineLoading(false);
    }
  };

  const handleRunAggregation = async () => {
    setAggRunning(true);
    try {
      const result = await api.runAggregation();
      setAggResult(result);
      setViewMode('clusters');
    } finally {
      setAggRunning(false);
    }
  };

  const handleApplySuggestion = async (s: BaselineSuggestion) => {
    const updated = await api.applyBaselineSuggestion(s.browserName);
    setBaseline(updated);
    setAppliedSuggestion(s.browserName);
    setAggResult(prev => prev ? {
      ...prev,
      baselineSuggestions: prev.baselineSuggestions.map(bs =>
        bs.browserName === s.browserName ? { ...bs, applied: true } : bs
      ),
    } : null);
    setTimeout(() => setAppliedSuggestion(null), 3000);
  };

  const clustersByBrowser = aggResult
    ? BROWSERS.map(name => ({
        name,
        clusters: aggResult.clusters.filter(c => c.browserName === name),
      })).filter(g => g.clusters.length > 0)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">指纹库管理</h1>
          <p className="text-sm text-slate-400 mt-1">维护主流浏览器版本的兼容性指纹库和项目基线版本</p>
        </div>
        <button
          onClick={handleRunAggregation}
          disabled={aggRunning}
          className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5 disabled:opacity-50"
        >
          {aggRunning ? (
            <><Zap className="w-3 h-3 animate-pulse" /> 分析中...</>
          ) : (
            <><Brain className="w-3 h-3" /> 智能聚合分析</>
          )}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-slate-800/60 rounded-lg p-0.5">
                <button
                  onClick={() => setViewMode('library')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    viewMode === 'library' ? 'bg-brand-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Fingerprint className="w-3 h-3 inline mr-1" />
                  指纹库
                </button>
                <button
                  onClick={() => setViewMode('clusters')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    viewMode === 'clusters' ? 'bg-brand-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Layers className="w-3 h-3 inline mr-1" />
                  集群视图
                  {aggResult && aggResult.clusterCount > 0 && (
                    <span className="ml-1 text-[9px] bg-brand-500/30 px-1 rounded">{aggResult.clusterCount}</span>
                  )}
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {(['all', ...BROWSERS] as const).map((b) => (
                <button
                  key={b}
                  onClick={() => setFilter(b)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    filter === b
                      ? 'bg-brand-500 text-white'
                      : 'bg-slate-800/60 text-slate-400 hover:text-white hover:bg-slate-750'
                  }`}
                >
                  {b === 'all' ? '全部' : b}
                </button>
              ))}
            </div>
          </div>

          {viewMode === 'library' ? (
            loading ? (
              <div className="py-16 text-center text-slate-500 animate-pulse">加载中...</div>
            ) : (
              <div className="space-y-5">
                {grouped.map((group) => (
                  <div key={group.name}>
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className="w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold text-white"
                        style={{ background: getBrowserColor(group.name) }}
                      >
                        {group.name[0]}
                      </div>
                      <span className="text-sm font-medium text-slate-300">{group.name}</span>
                      <span className="text-xs text-slate-500">{group.items.length} 个版本</span>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {group.items.map((fp) => {
                        const supported = fp.features.filter((f) => f.supported).length;
                        const total = fp.features.length;
                        const rate = Math.round((supported / total) * 100);
                        return (
                          <div key={fp._id} className="glass-card-hover p-3">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-display text-sm font-bold text-white">v{fp.browserVersion}</span>
                              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                                rate >= 90 ? 'bg-accent-green/15 text-accent-green'
                                  : rate >= 70 ? 'bg-accent-yellow/15 text-accent-yellow'
                                  : 'bg-accent-red/15 text-accent-red'
                              }`}>
                                {rate}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div className={`h-full rounded-full ${
                                rate >= 90 ? 'bg-accent-green' : rate >= 70 ? 'bg-accent-yellow' : 'bg-accent-red'
                              }`} style={{ width: `${rate}%` }} />
                            </div>
                            <div className="text-[10px] text-slate-500 mt-1.5 font-mono">{fp.osName}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : aggResult ? (
            <div className="space-y-5">
              {clustersByBrowser.length === 0 ? (
                <div className="py-12 text-center">
                  <Layers className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">暂无集群数据</p>
                  <p className="text-[10px] text-slate-600 mt-1">需要足够多的指纹样本才能形成集群</p>
                </div>
              ) : (
                clustersByBrowser.map(({ name, clusters }) => (
                  <div key={name}>
                    <div className="flex items-center gap-2 mb-3">
                      <div
                        className="w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold text-white"
                        style={{ background: getBrowserColor(name) }}
                      >
                        {name[0]}
                      </div>
                      <span className="text-sm font-medium text-slate-300">{name}</span>
                      <span className="text-xs text-slate-500">{clusters.length} 个集群</span>
                      <span className="text-[10px] text-accent-green">
                        {clusters.filter(c => c.isStable).length} 稳定
                      </span>
                    </div>
                    <div className="space-y-2">
                      {clusters.map((cluster) => (
                        <div
                          key={cluster.id}
                          className={`rounded-lg border transition-colors cursor-pointer ${
                            expandedCluster === cluster.id
                              ? 'border-brand-500/40 bg-brand-500/5'
                              : 'border-slate-800/60 bg-slate-800/20 hover:border-slate-700'
                          }`}
                          onClick={() => setExpandedCluster(expandedCluster === cluster.id ? null : cluster.id)}
                        >
                          <div className="p-3 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-1.5">
                                <Shield className={`w-3.5 h-3.5 ${cluster.isStable ? 'text-accent-green' : 'text-slate-500'}`} />
                                <span className="text-xs font-medium text-white">
                                  v{cluster.versionRange.min} ~ v{cluster.versionRange.max}
                                </span>
                              </div>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded ${
                                cluster.isStable ? 'bg-accent-green/15 text-accent-green' : 'bg-accent-yellow/15 text-accent-yellow'
                              }`}>
                                {cluster.isStable ? '稳定' : '观察中'}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-[10px] text-slate-500">
                              <span>{cluster.memberCount} 样本</span>
                              <span>推定 v{cluster.inferredVersion}</span>
                              <span>稳定性 {Math.round(cluster.stability * 100)}%</span>
                            </div>
                          </div>
                          {expandedCluster === cluster.id && (
                            <div className="px-3 pb-3 border-t border-slate-800/40 pt-3">
                              <div className="text-[10px] text-slate-500 mb-2">特征签名</div>
                              <div className="code-block text-[9px] max-h-16 overflow-auto mb-3 font-mono leading-relaxed">
                                {cluster.signature.match(/.{1,18}/g)?.map((chunk, i) => (
                                  <span key={i} className="block">{chunk}</span>
                                ))}
                              </div>
                              <div className="text-[10px] text-slate-500 mb-1.5">覆盖版本</div>
                              <div className="flex flex-wrap gap-1 mb-3">
                                {cluster.sampleVersions.map(v => (
                                  <span key={v} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800/60 text-slate-400 font-mono">
                                    v{v}
                                  </span>
                                ))}
                              </div>
                              <div className="text-[10px] text-slate-500 mb-1.5">质心兼容率（按类别）</div>
                              <div className="grid grid-cols-3 gap-2">
                                {['css', 'es', 'webapi'].map(cat => {
                                  const feats = cluster.centroidFeatures.filter(f => f.category === cat);
                                  const supported = feats.filter(f => f.supported).length;
                                  const total = feats.length;
                                  return (
                                    <div key={cat} className="bg-slate-800/40 rounded p-2 text-center">
                                      <div className="text-[9px] text-slate-500 uppercase">{cat}</div>
                                      <div className="text-xs font-bold text-white">{supported}/{total}</div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="py-12 text-center">
              <Brain className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-sm text-slate-500">尚未运行聚合分析</p>
              <p className="text-[10px] text-slate-600 mt-1">点击右上角「智能聚合分析」开始</p>
            </div>
          )}
        </div>

        <div className="space-y-5">
          {aggResult && aggResult.baselineSuggestions.length > 0 && (
            <div className="glass-card p-5 border border-accent-yellow/20">
              <h3 className="section-title mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent-yellow" />
                基线优化建议
              </h3>
              <div className="space-y-2.5">
                {aggResult.baselineSuggestions.map((s) => (
                  <div key={s.browserName} className="bg-slate-800/40 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className="w-5 h-5 rounded flex items-center justify-center text-[8px] font-bold text-white"
                        style={{ background: getBrowserColor(s.browserName) }}
                      >
                        {s.browserName[0]}
                      </div>
                      <span className="text-xs font-medium text-white">{s.browserName}</span>
                    </div>
                    <div className="flex items-center gap-2 mb-2 text-xs">
                      <span className="text-slate-500 font-mono">v{s.currentBaseline}</span>
                      <ArrowRight className="w-3 h-3 text-accent-green" />
                      <span className="text-accent-green font-mono font-bold">v{s.suggestedBaseline}</span>
                      <span className="text-[9px] text-slate-600 ml-auto">置信度 {Math.round(s.confidence * 100)}%</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mb-2 leading-relaxed">{s.reason}</p>
                    <button
                      onClick={() => handleApplySuggestion(s)}
                      disabled={s.applied || appliedSuggestion === s.browserName}
                      className={`w-full text-[10px] py-1.5 rounded-lg font-medium transition-colors ${
                        s.applied || appliedSuggestion === s.browserName
                          ? 'bg-accent-green/20 text-accent-green'
                          : 'bg-brand-500/20 text-brand-400 hover:bg-brand-500/30'
                      }`}
                    >
                      {s.applied || appliedSuggestion === s.browserName ? '✓ 已应用到基线' : '应用此建议'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="glass-card p-5">
            <h3 className="section-title mb-4 flex items-center gap-2">
              <Save className="w-4 h-4 text-accent-green" />
              基线版本配置
            </h3>
            <p className="text-xs text-slate-500 mb-4">设置项目支持的最低浏览器版本，低于此版本的兼容性差异将被标记为风险</p>

            <div className="space-y-3.5">
              {BROWSERS.map((browser) => (
                <div key={browser}>
                  <label className="flex items-center gap-2 text-sm text-slate-300 mb-1.5">
                    <div
                      className="w-5 h-5 rounded flex items-center justify-center text-[9px] font-bold text-white"
                      style={{ background: getBrowserColor(browser) }}
                    >
                      {browser[0]}
                    </div>
                    {browser}
                  </label>
                  <input
                    type="text"
                    value={baseline[browser.toLowerCase() as keyof BaselineConfig] || ''}
                    onChange={(e) =>
                      setBaseline((b) => ({ ...b, [browser.toLowerCase()]: e.target.value }))
                    }
                    className="input-field font-mono text-sm"
                    placeholder="例如: 90"
                  />
                </div>
              ))}
            </div>

            <button
              onClick={handleSaveBaseline}
              disabled={baselineLoading}
              className="btn-primary w-full mt-5 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {savedTip ? (
                <><Check className="w-4 h-4" /> 已保存</>
              ) : baselineLoading ? (
                '保存中...'
              ) : (
                <><Save className="w-4 h-4" /> 保存配置</>
              )}
            </button>
          </div>

          <div className="glass-card p-5">
            <h3 className="section-title mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4 text-brand-400" />
              新增指纹
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              在目标浏览器中运行探针脚本后，可将采集的指纹导入指纹库
            </p>
            <div className="code-block text-[10px] max-h-32 overflow-auto mb-3">
              <div className="text-slate-500">// 在浏览器控制台执行获取当前指纹</div>
              <div>console.log(JSON.stringify(window.__BROWSER_FINGERPRINT__))</div>
            </div>
            <button className="btn-ghost w-full flex items-center justify-center gap-2 text-sm">
              <Plus className="w-4 h-4" /> 上传指纹 JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
