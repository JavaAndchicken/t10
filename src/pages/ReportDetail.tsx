import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Monitor,
  Globe,
  MonitorSmartphone,
  Layers,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  XCircle,
  Minus,
  ExternalLink,
  Wrench,
  Code2,
} from 'lucide-react';
import { api } from '@/lib/api';
import type { DetectionReport, CompatibilityRisk, FeatureCategory } from '../../shared/types';
import { RiskChip, formatDateTime, getBrowserColor } from '@/components/RiskChip';

const CATEGORY_TABS: { key: 'all' | FeatureCategory; label: string; icon: any }[] = [
  { key: 'all', label: '全部', icon: Layers },
  { key: 'css', label: 'CSS 属性', icon: Code2 },
  { key: 'es', label: 'ES 语法', icon: Code2 },
  { key: 'webapi', label: 'Web API', icon: Globe },
];

function RiskItem({ risk }: { risk: CompatibilityRisk }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="border-b border-slate-800/50 last:border-0">
      <div
        onClick={() => setExpanded((e) => !e)}
        className="p-4 hover:bg-slate-800/30 cursor-pointer transition-colors flex items-start gap-4"
      >
        <RiskChip level={risk.riskLevel} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-white">{risk.featureName}</span>
            <span className="chip chip-info text-[10px] font-mono">{risk.category}</span>
          </div>
          <p className="text-sm text-slate-400 mt-1">{risk.description}</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className={`chip ${risk.baselineSupport ? 'chip-success' : 'chip-high'} text-[10px]`}>
            基线: {risk.baselineSupport ? '✓' : '✗'}
          </span>
          <span className={`chip ${risk.currentSupport ? 'chip-success' : 'chip-high'} text-[10px]`}>
            当前: {risk.currentSupport ? '✓' : '✗'}
          </span>
        </div>
      </div>
      {expanded && (
        <div className="px-4 pb-4 pt-0 ml-[88px] space-y-3 animate-slide-up">
          <div className="grid grid-cols-2 gap-3">
            <div className="glass-card p-3 border-l-4 border-accent-orange/60">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                <Wrench className="w-3.5 h-3.5" />
                修复建议
              </div>
              <p className="text-sm text-slate-200">{risk.fixSuggestion || '暂无修复建议'}</p>
            </div>
            <div className="glass-card p-3 border-l-4 border-brand-500/60">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                <Globe className="w-3.5 h-3.5" />
                影响浏览器
              </div>
              <p className="text-sm text-slate-200">
                {risk.affectedBrowsers.length > 0 ? risk.affectedBrowsers.join('、') : '当前浏览器'}
              </p>
            </div>
          </div>
          {risk.mdnUrl && (
            <a
              href={risk.mdnUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-brand-400 hover:text-brand-300 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              查看 MDN 文档
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export default function ReportDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState<DetectionReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | FeatureCategory>('all');

  useEffect(() => {
    if (!id) return;
    api.getReport(id).then((r) => {
      setReport(r);
      setLoading(false);
    });
  }, [id]);

  if (loading || !report) {
    return (
      <div className="glass-card p-12 text-center text-slate-500 animate-pulse">
        加载报告详情中...
      </div>
    );
  }

  const fp = report.fingerprint;
  const rate = Math.round((report.supportedCount / report.totalFeatures) * 100);
  const filteredRisks =
    activeTab === 'all' ? report.risks : report.risks.filter((r) => r.category === activeTab);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/reports')}
          className="btn-ghost flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> 返回
        </button>
      </div>

      <div className="grid grid-cols-4 gap-5">
        <div className="col-span-1 space-y-5">
          <div className="glass-card p-5">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-sm font-bold text-white shadow-glow"
                style={{ background: getBrowserColor(fp.browserName) }}
              >
                {fp.browserName?.[0] || '?'}
              </div>
              <div>
                <h3 className="font-display font-semibold text-white">
                  {fp.browserName} {fp.browserVersion}
                </h3>
                <p className="text-xs text-slate-500">{fp.osName} {fp.osVersion}</p>
              </div>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5"><MonitorSmartphone className="w-3.5 h-3.5" /> 屏幕</span>
                <span className="text-slate-200 font-mono">{fp.screenWidth}×{fp.screenHeight}</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5"><Monitor className="w-3.5 h-3.5" /> DPR</span>
                <span className="text-slate-200 font-mono">×{fp.devicePixelRatio}</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5"><Globe className="w-3.5 h-3.5" /> 基线版本</span>
                <span className="text-slate-200 font-mono">{report.baselineVersion}</span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-800/60">
              <div className="text-xs text-slate-500">指纹哈希</div>
              <div className="font-mono text-[10px] text-slate-400 mt-1 break-all">{fp.fingerprintHash}</div>
            </div>
          </div>

          <div className="glass-card p-5">
            <h4 className="text-sm font-medium text-slate-400 mb-3">兼容性统计</h4>
            <div className="relative w-full h-32 flex items-center justify-center mb-4">
              <svg className="w-28 h-28 -rotate-90">
                <circle cx="56" cy="56" r="48" stroke="#1e293b" strokeWidth="10" fill="none" />
                <circle
                  cx="56" cy="56" r="48"
                  stroke={rate >= 90 ? '#10B981' : rate >= 70 ? '#F59E0B' : '#EF4444'}
                  strokeWidth="10" fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${(rate / 100) * 301.6} 301.6`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-2xl font-bold text-white">{rate}%</span>
                <span className="text-[10px] text-slate-500">兼容率</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-slate-850/50 rounded-lg p-2">
                <div className="text-sm font-bold text-accent-green">{report.supportedCount}</div>
                <div className="text-[10px] text-slate-500">已支持</div>
              </div>
              <div className="bg-slate-850/50 rounded-lg p-2">
                <div className="text-sm font-bold text-accent-yellow">{report.partialCount}</div>
                <div className="text-[10px] text-slate-500">部分</div>
              </div>
              <div className="bg-slate-850/50 rounded-lg p-2">
                <div className="text-sm font-bold text-accent-red">{report.unsupportedCount}</div>
                <div className="text-[10px] text-slate-500">不支持</div>
              </div>
            </div>
          </div>

          <div className="glass-card p-5 space-y-3">
            <h4 className="text-sm font-medium text-slate-400">风险汇总</h4>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm text-slate-300">
                <AlertTriangle className="w-4 h-4 text-accent-red" /> 高风险
              </span>
              <span className="chip chip-high">{report.riskSummary.high}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm text-slate-300">
                <AlertCircle className="w-4 h-4 text-accent-orange" /> 中风险
              </span>
              <span className="chip chip-medium">{report.riskSummary.medium}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm text-slate-300">
                <Info className="w-4 h-4 text-brand-400" /> 低风险
              </span>
              <span className="chip chip-low">{report.riskSummary.low}</span>
            </div>
          </div>
        </div>

        <div className="col-span-3 space-y-5">
          <div className="glass-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="font-display text-xl font-bold text-white">兼容性风险报告</h2>
                  <RiskChip level={report.riskSummary.high > 0 ? 'high' : report.riskSummary.medium > 0 ? 'medium' : 'low'} />
                </div>
                <div className="flex items-center gap-4 text-sm text-slate-400">
                  <span className="flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5" />
                    项目: <span className="font-mono text-slate-300">{report.projectName}</span>
                  </span>
                  <span>检测时间: {formatDateTime(report.createdAt!)}</span>
                  <Link to={report.pageUrl} target="_blank" className="inline-flex items-center gap-1 text-brand-400 hover:text-brand-300">
                    <ExternalLink className="w-3.5 h-3.5" /> 访问页面
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-card">
            <div className="flex items-center border-b border-slate-800/60 px-2">
              {CATEGORY_TABS.map((tab) => {
                const count = tab.key === 'all' ? report.risks.length : report.risks.filter(r => r.category === tab.key).length;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-4 py-3 text-sm font-medium transition-colors relative flex items-center gap-2 ${
                      activeTab === tab.key ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                    {count > 0 && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${activeTab === tab.key ? 'bg-brand-500 text-white' : 'bg-slate-800 text-slate-400'}`}>
                        {count}
                      </span>
                    )}
                    {activeTab === tab.key && (
                      <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-brand-500 rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>

            {filteredRisks.length === 0 ? (
              <div className="p-12 text-center">
                <CheckCircle2 className="w-12 h-12 text-accent-green mx-auto mb-3 opacity-60" />
                <p className="text-slate-400">该分类下无兼容性风险</p>
              </div>
            ) : (
              <div>
                {filteredRisks.map((risk, idx) => (
                  <RiskItem key={`${risk.featureKey}-${idx}`} risk={risk} />
                ))}
              </div>
            )}
          </div>

          <div className="glass-card p-5">
            <h3 className="section-title mb-4 flex items-center gap-2">
              <Code2 className="w-4 h-4 text-brand-400" />
              检测项支持情况热图
            </h3>
            <div className="grid grid-cols-10 gap-1">
              {fp.features.map((f) => (
                <div
                  key={f.key}
                  className={`aspect-square rounded-md flex items-center justify-center transition-all hover:scale-110 ${
                    !f.supported
                      ? 'bg-accent-red/70'
                      : f.partialSupport
                      ? 'bg-accent-yellow/70'
                      : 'bg-accent-green/70'
                  }`}
                  title={`${f.name} - ${f.supported ? (f.partialSupport ? '部分支持' : '已支持') : '不支持'}`}
                >
                  {!f.supported ? <XCircle className="w-3 h-3 text-white/80" /> : f.partialSupport ? <Minus className="w-3 h-3 text-white/80" /> : <CheckCircle2 className="w-3 h-3 text-white/80" />}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-5 mt-4 text-xs text-slate-400">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-accent-green/70 inline-block" /> 已支持</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-accent-yellow/70 inline-block" /> 部分支持</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-accent-red/70 inline-block" /> 不支持</span>
              <span className="ml-auto font-mono">共 {fp.features.length} 项检测</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
