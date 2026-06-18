import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ChevronRight, ChevronLeft, AlertTriangle, AlertCircle, Info, Filter } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime, getBrowserColor } from '@/components/RiskChip';

interface ReportItem {
  id: string;
  projectName: string;
  pageUrl: string;
  browserName: string;
  browserVersion: string;
  osName: string;
  riskSummary: { high: number; medium: number; low: number; info: number };
  totalFeatures: number;
  supportedCount: number;
  unsupportedCount: number;
  createdAt: string;
}

export default function Reports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRisk, setFilterRisk] = useState<'all' | 'high' | 'medium' | 'none'>('all');

  useEffect(() => {
    setLoading(true);
    api.getReports(page, pageSize).then((res) => {
      let list = res.reports as ReportItem[];
      if (search) {
        const s = search.toLowerCase();
        list = list.filter(
          (r) =>
            r.projectName.toLowerCase().includes(s) ||
            r.pageUrl.toLowerCase().includes(s) ||
            r.browserName.toLowerCase().includes(s)
        );
      }
      if (filterRisk === 'high') list = list.filter((r) => r.riskSummary.high > 0);
      else if (filterRisk === 'medium') list = list.filter((r) => r.riskSummary.medium > 0 || r.riskSummary.high > 0);
      else if (filterRisk === 'none') list = list.filter((r) => r.riskSummary.high + r.riskSummary.medium === 0);
      setReports(list);
      setTotal(res.total);
      setLoading(false);
    });
  }, [page, pageSize, search, filterRisk]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">检测报告</h1>
          <p className="text-sm text-slate-400 mt-1">查看所有浏览器兼容性检测历史报告</p>
        </div>
      </div>

      <div className="glass-card p-4">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索项目名、页面 URL、浏览器..."
              className="input-field pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-500" />
            {(['all', 'high', 'medium', 'none'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilterRisk(f)}
                className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  filterRisk === f
                    ? 'bg-brand-500 text-white'
                    : 'bg-slate-800/60 text-slate-400 hover:text-white hover:bg-slate-750'
                }`}
              >
                {f === 'all' ? '全部' : f === 'high' ? '含高风险' : f === 'medium' ? '含中高风险' : '无风险'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800/60 text-xs text-slate-500 uppercase tracking-wider bg-slate-900/40">
              <th className="text-left py-3.5 px-5 font-medium">浏览器</th>
              <th className="text-left py-3.5 px-5 font-medium">项目</th>
              <th className="text-left py-3.5 px-5 font-medium">页面 URL</th>
              <th className="text-left py-3.5 px-5 font-medium">风险概览</th>
              <th className="text-left py-3.5 px-5 font-medium">兼容率</th>
              <th className="text-left py-3.5 px-5 font-medium">检测时间</th>
              <th className="py-3.5 px-5" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="py-20 text-center text-slate-500">
                  <div className="animate-pulse">加载中...</div>
                </td>
              </tr>
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-20 text-center text-slate-500">
                  暂无匹配的检测报告
                </td>
              </tr>
            ) : (
              reports.map((r, idx) => {
                const rate = Math.round((r.supportedCount / r.totalFeatures) * 100);
                return (
                  <tr
                    key={r.id}
                    onClick={() => navigate(`/reports/${r.id}`)}
                    className={`border-b border-slate-800/40 last:border-0 hover:bg-slate-800/30 cursor-pointer transition-colors ${
                      idx % 2 === 0 ? 'bg-slate-900/20' : ''
                    }`}
                  >
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold text-white shadow-sm"
                          style={{ background: getBrowserColor(r.browserName) }}
                        >
                          {r.browserName?.[0] || '?'}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-white">
                            {r.browserName} {r.browserVersion}
                          </div>
                          <div className="text-xs text-slate-500">{r.osName}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="chip chip-info font-mono">{r.projectName}</span>
                    </td>
                    <td className="py-3.5 px-5 text-sm text-slate-400 font-mono max-w-[280px] truncate">
                      {r.pageUrl}
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex gap-1.5 items-center">
                        {r.riskSummary.high > 0 && (
                          <span className="chip chip-high text-[10px]">
                            <AlertTriangle className="w-2.5 h-2.5" />
                            高 {r.riskSummary.high}
                          </span>
                        )}
                        {r.riskSummary.medium > 0 && (
                          <span className="chip chip-medium text-[10px]">
                            <AlertCircle className="w-2.5 h-2.5" />
                            中 {r.riskSummary.medium}
                          </span>
                        )}
                        {r.riskSummary.low > 0 && (
                          <span className="chip chip-low text-[10px]">
                            <Info className="w-2.5 h-2.5" />
                            低 {r.riskSummary.low}
                          </span>
                        )}
                        {r.riskSummary.high + r.riskSummary.medium + r.riskSummary.low === 0 && (
                          <span className="chip chip-success text-[10px]">✓ 全部兼容</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-24 h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              rate >= 90 ? 'bg-accent-green' : rate >= 70 ? 'bg-accent-yellow' : 'bg-accent-red'
                            }`}
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                        <span className="text-sm font-mono text-slate-300 w-10">{rate}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-500 font-mono">
                      {formatDateTime(r.createdAt)}
                    </td>
                    <td className="py-3.5 px-5">
                      <ChevronRight className="w-4 h-4 text-slate-600" />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between p-4 border-t border-slate-800/60 bg-slate-900/30">
          <span className="text-sm text-slate-500">
            共 <span className="text-white font-medium">{total}</span> 条记录
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-ghost disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-sm"
            >
              <ChevronLeft className="w-4 h-4" /> 上一页
            </button>
            <span className="text-sm text-slate-400 px-3">
              {page} / {totalPages || 1}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages || 1, p + 1))}
              disabled={page >= (totalPages || 1)}
              className="btn-ghost disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-sm"
            >
              下一页 <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
