import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  Area,
  AreaChart,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  Globe2,
  FileText,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  Info,
  Brain,
  Sparkles,
  Layers,
  Zap,
} from 'lucide-react';
import { api } from '@/lib/api';
import type { OverviewStats, DetectionReport, AggregationResult, BaselineSuggestion } from '../../shared/types';
import { RiskChip, formatDateTime, getBrowserColor } from '@/components/RiskChip';
import { useAppStore } from '@/store/appStore';

const CATEGORY_COLORS = {
  css: '#3B82F6',
  es: '#8B5CF6',
  webapi: '#F97316',
};

const CATEGORY_LABELS = {
  css: 'CSS 属性',
  es: 'ES 语法',
  webapi: 'Web API',
};

function StatCard({
  icon: Icon,
  label,
  value,
  trend,
  accent,
}: {
  icon: any;
  label: string;
  value: string | number;
  trend?: string;
  accent: string;
}) {
  return (
    <div className="glass-card-hover p-5 group">
      <div className="flex items-start justify-between">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: `${accent}20`, color: accent }}
        >
          <Icon className="w-5 h-5" />
        </div>
        {trend && (
          <span className="chip chip-success text-[10px]">
            <TrendingUp className="w-3 h-3" />
            {trend}
          </span>
        )}
      </div>
      <div className="mt-4">
        <div className="font-display text-3xl font-bold text-white">{value}</div>
        <div className="text-sm text-slate-400 mt-1">{label}</div>
      </div>
    </div>
  );
}

function RecentReportRow({ report, onClick }: { report: DetectionReport; onClick: () => void }) {
  const browser = report.fingerprint as any;
  return (
    <tr
      onClick={onClick}
      className="border-b border-slate-800/50 last:border-0 hover:bg-slate-800/30 cursor-pointer transition-colors"
    >
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white"
            style={{ background: getBrowserColor(browser?.browserName) }}
          >
            {browser?.browserName?.[0] || '?'}
          </div>
          <div>
            <div className="text-sm font-medium text-white">
              {browser?.browserName} {browser?.browserVersion}
            </div>
            <div className="text-xs text-slate-500">{browser?.osName}</div>
          </div>
        </div>
      </td>
      <td className="py-3 px-4 text-sm text-slate-300 font-mono">{report.projectName}</td>
      <td className="py-3 px-4 text-xs text-slate-400 max-w-[220px] truncate">{report.pageUrl}</td>
      <td className="py-3 px-4">
        <div className="flex gap-1.5 items-center">
          {report.riskSummary.high > 0 && (
            <span className="chip chip-high text-[10px]">
              <AlertTriangle className="w-2.5 h-2.5" />
              {report.riskSummary.high}
            </span>
          )}
          {report.riskSummary.medium > 0 && (
            <span className="chip chip-medium text-[10px]">
              <AlertCircle className="w-2.5 h-2.5" />
              {report.riskSummary.medium}
            </span>
          )}
          {report.riskSummary.low > 0 && (
            <span className="chip chip-low text-[10px]">
              <Info className="w-2.5 h-2.5" />
              {report.riskSummary.low}
            </span>
          )}
          {report.riskSummary.high + report.riskSummary.medium + report.riskSummary.low === 0 && (
            <span className="chip chip-success text-[10px]">无风险</span>
          )}
        </div>
      </td>
      <td className="py-3 px-4 text-xs text-slate-500">{formatDateTime(report.createdAt!)}</td>
      <td className="py-3 px-4">
        <ChevronRight className="w-4 h-4 text-slate-500" />
      </td>
    </tr>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { setOverviewStats, overviewStats } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [aggResult, setAggResult] = useState<AggregationResult | null>(null);
  const [aggRunning, setAggRunning] = useState(false);
  const [appliedSuggestion, setAppliedSuggestion] = useState<string | null>(null);

  useEffect(() => {
    api.getOverviewStats().then((stats) => {
      setOverviewStats(stats);
      setLoading(false);
    });
    api.getAggregationResult().then((r) => {
      if (r) setAggResult(r);
    });
  }, [setOverviewStats]);

  const handleRunAggregation = async () => {
    setAggRunning(true);
    try {
      const result = await api.runAggregation();
      setAggResult(result);
    } finally {
      setAggRunning(false);
    }
  };

  const handleApplySuggestion = async (s: BaselineSuggestion) => {
    await api.applyBaselineSuggestion(s.browserName);
    setAppliedSuggestion(s.browserName);
    setAggResult(prev => prev ? {
      ...prev,
      baselineSuggestions: prev.baselineSuggestions.map(bs =>
        bs.browserName === s.browserName ? { ...bs, applied: true } : bs
      ),
    } : null);
    setTimeout(() => setAppliedSuggestion(null), 3000);
  };

  if (loading || !overviewStats) {
    return (
      <div className="grid grid-cols-4 gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card h-32 animate-pulse" />
        ))}
      </div>
    );
  }

  const categoryData = Object.entries(overviewStats.categoryDistribution).map(([k, v]) => ({
    name: CATEGORY_LABELS[k as keyof typeof CATEGORY_LABELS],
    value: v,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">监控概览</h1>
          <p className="text-sm text-slate-400 mt-1">实时掌握浏览器兼容性风险情况</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-5">
        <StatCard
          icon={FileText}
          label="总检测次数"
          value={overviewStats.totalReports}
          trend="+12%"
          accent="#3B82F6"
        />
        <StatCard
          icon={AlertTriangle}
          label="高风险项"
          value={overviewStats.highRisks}
          accent="#EF4444"
        />
        <StatCard
          icon={AlertCircle}
          label="中风险项"
          value={overviewStats.mediumRisks}
          accent="#F97316"
        />
        <StatCard
          icon={Globe2}
          label="覆盖浏览器版本"
          value={overviewStats.uniqueBrowsers}
          accent="#10B981"
        />
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand-400" />
              近30天检测趋势
            </h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overviewStats.trendData}>
                <defs>
                  <linearGradient id="gradHigh" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradMedium" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#475569" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#475569" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    background: '#0F172A',
                    border: '1px solid #1e293b',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="high" stroke="#EF4444" fill="url(#gradHigh)" strokeWidth={2} name="高风险" />
                <Area type="monotone" dataKey="medium" stroke="#F97316" fill="url(#gradMedium)" strokeWidth={2} name="中风险" />
                <Line type="monotone" dataKey="total" stroke="#3B82F6" strokeWidth={2} dot={false} name="检测次数" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5">
          <h3 className="section-title mb-4">风险类别分布</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  dataKey="value"
                  strokeWidth={0}
                  paddingAngle={3}
                >
                  {categoryData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={Object.values(CATEGORY_COLORS)[index]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: '#0F172A',
                    border: '1px solid #1e293b',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="glass-card p-5 border border-brand-500/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none" />
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title flex items-center gap-2">
            <Brain className="w-4 h-4 text-brand-400" />
            智能学习引擎
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-400 font-normal">Auto</span>
          </h3>
          <button
            onClick={handleRunAggregation}
            disabled={aggRunning}
            className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5 disabled:opacity-50"
          >
            {aggRunning ? (
              <><Zap className="w-3 h-3 animate-pulse" /> 分析中...</>
            ) : (
              <><Sparkles className="w-3 h-3" /> 运行聚合分析</>
            )}
          </button>
        </div>

        {aggResult ? (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-3">
              <div className="bg-slate-800/40 rounded-lg p-3 text-center">
                <div className="font-display text-xl font-bold text-white">{aggResult.totalFingerprints}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">指纹样本</div>
              </div>
              <div className="bg-slate-800/40 rounded-lg p-3 text-center">
                <div className="font-display text-xl font-bold text-brand-400">{aggResult.clusterCount}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">识别集群</div>
              </div>
              <div className="bg-slate-800/40 rounded-lg p-3 text-center">
                <div className="font-display text-xl font-bold text-accent-green">{aggResult.stableClusterCount}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">稳定集群</div>
              </div>
              <div className="bg-slate-800/40 rounded-lg p-3 text-center">
                <div className="font-display text-xl font-bold text-accent-yellow">{aggResult.baselineSuggestions.length}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">基线建议</div>
              </div>
            </div>

            {aggResult.baselineSuggestions.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <Sparkles className="w-3 h-3 text-accent-yellow" />
                  <span className="text-xs font-medium text-slate-300">基线优化建议</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {aggResult.baselineSuggestions.map((s) => (
                    <div key={s.browserName} className="bg-slate-800/30 rounded-lg p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-6 h-6 rounded flex items-center justify-center text-[9px] font-bold text-white"
                          style={{ background: getBrowserColor(s.browserName) }}
                        >
                          {s.browserName[0]}
                        </div>
                        <div>
                          <div className="text-xs text-white font-medium">
                            {s.browserName}
                            <span className="text-slate-500 mx-1">→</span>
                            <span className="text-accent-green">v{s.suggestedBaseline}</span>
                          </div>
                          <div className="text-[10px] text-slate-500">当前 v{s.currentBaseline} · 置信度 {Math.round(s.confidence * 100)}%</div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleApplySuggestion(s)}
                        disabled={s.applied || appliedSuggestion === s.browserName}
                        className={`text-[10px] px-2.5 py-1 rounded-lg font-medium transition-colors ${
                          s.applied || appliedSuggestion === s.browserName
                            ? 'bg-accent-green/20 text-accent-green'
                            : 'bg-brand-500/20 text-brand-400 hover:bg-brand-500/30'
                        }`}
                      >
                        {s.applied || appliedSuggestion === s.browserName ? '已应用' : '应用'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {aggResult.clusters.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <Layers className="w-3 h-3 text-brand-400" />
                  <span className="text-xs font-medium text-slate-300">指纹集群概览</span>
                </div>
                <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                  {aggResult.clusters.slice(0, 9).map((c) => (
                    <div key={c.id} className="bg-slate-800/30 rounded-lg p-2.5">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5">
                          <div
                            className="w-4 h-4 rounded flex items-center justify-center text-[7px] font-bold text-white"
                            style={{ background: getBrowserColor(c.browserName) }}
                          >
                            {c.browserName[0]}
                          </div>
                          <span className="text-[11px] font-medium text-white">v{c.versionRange.min}~{c.versionRange.max}</span>
                        </div>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded ${
                          c.isStable ? 'bg-accent-green/15 text-accent-green' : 'bg-slate-700/50 text-slate-400'
                        }`}>
                          {c.isStable ? '稳定' : '观察'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {c.memberCount} 样本 · 推定 v{c.inferredVersion}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-[10px] text-slate-600 text-right">
              上次分析: {formatDateTime(aggResult.lastAggregatedAt)}
            </div>
          </div>
        ) : (
          <div className="py-8 text-center">
            <Brain className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-sm text-slate-500">尚未运行聚合分析</p>
            <p className="text-[10px] text-slate-600 mt-1">点击上方按钮，让系统自动学习指纹模式并优化基线配置</p>
          </div>
        )}
      </div>

      <div className="glass-card">
        <div className="flex items-center justify-between p-5 border-b border-slate-800/60">
          <h3 className="section-title">最近检测报告</h3>
          <button
            onClick={() => navigate('/reports')}
            className="text-sm text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors"
          >
            查看全部 <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800/60 text-xs text-slate-500 uppercase tracking-wider">
              <th className="text-left py-3 px-4 font-medium">浏览器</th>
              <th className="text-left py-3 px-4 font-medium">项目</th>
              <th className="text-left py-3 px-4 font-medium">页面</th>
              <th className="text-left py-3 px-4 font-medium">风险</th>
              <th className="text-left py-3 px-4 font-medium">检测时间</th>
              <th className="py-3 px-4" />
            </tr>
          </thead>
          <tbody>
            {overviewStats.recentReports.map((r) => (
              <RecentReportRow
                key={r.id}
                report={r}
                onClick={() => navigate(`/reports/${r.id}`)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
