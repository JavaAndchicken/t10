import { useEffect, useState } from 'react';
import {
  Settings as SettingsIcon,
  Bell,
  Send,
  Check,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  Webhook,
  ShieldAlert,
} from 'lucide-react';
import { api } from '@/lib/api';
import type { WebhookConfig, RiskLevel } from '../../shared/types';
import { DEFAULT_WEBHOOK_CONFIG } from '../../shared/constants';

const RISK_LEVELS: Array<{ key: RiskLevel; label: string; className: string }> = [
  { key: 'high', label: '高风险', className: 'chip-high' },
  { key: 'medium', label: '中风险', className: 'chip-medium' },
  { key: 'low', label: '低风险', className: 'chip-low' },
  { key: 'info', label: '提示信息', className: 'chip-info' },
];

export default function Settings() {
  const [config, setConfig] = useState<WebhookConfig>({ ...DEFAULT_WEBHOOK_CONFIG });
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedTip, setSavedTip] = useState(false);

  useEffect(() => {
    api.getWebhookConfig().then((cfg) => setConfig(cfg));
  }, []);

  const toggleRisk = (level: RiskLevel) => {
    setConfig((c) => ({
      ...c,
      triggerOnRiskLevels: c.triggerOnRiskLevels.includes(level)
        ? c.triggerOnRiskLevels.filter((l) => l !== level)
        : [...c.triggerOnRiskLevels, level],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateWebhookConfig(config);
      setSavedTip(true);
      setTimeout(() => setSavedTip(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!config.feishuWebhookUrl) {
      setTestResult({ ok: false, msg: '请先填写 Webhook URL' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const ok = await api.testWebhook(config.feishuWebhookUrl);
      setTestResult({ ok, msg: ok ? '测试消息已发送，请查看飞书群' : '发送失败，请检查 URL 和网络' });
    } catch (e) {
      setTestResult({ ok: false, msg: '请求异常：' + (e as Error).message });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">系统设置</h1>
        <p className="text-sm text-slate-400 mt-1">配置通知渠道、报警策略等系统参数</p>
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 space-y-5">
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-500/15 flex items-center justify-center">
                  <Webhook className="w-5 h-5 text-brand-400" />
                </div>
                <div>
                  <h3 className="section-title">飞书 Webhook 配置</h3>
                  <p className="text-xs text-slate-500">配置后检测报告将自动推送到指定飞书群</p>
                </div>
              </div>
              <button
                onClick={() => setConfig((c) => ({ ...c, enabled: !c.enabled }))}
                className="p-1"
              >
                {config.enabled ? (
                  <ToggleRight className="w-10 h-6 text-accent-green" />
                ) : (
                  <ToggleLeft className="w-10 h-6 text-slate-600" />
                )}
              </button>
            </div>

            <div className={`space-y-4 transition-opacity ${config.enabled ? '' : 'opacity-50 pointer-events-none'}`}>
              <div>
                <label className="text-sm text-slate-300 block mb-1.5">Webhook URL</label>
                <input
                  type="text"
                  value={config.feishuWebhookUrl}
                  onChange={(e) => setConfig((c) => ({ ...c, feishuWebhookUrl: e.target.value }))}
                  placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/xxxxx"
                  className="input-field font-mono text-sm"
                />
                <p className="text-xs text-slate-500 mt-1.5">
                  在飞书群中添加「自定义机器人」后，将 Webhook 地址粘贴到此处
                </p>
              </div>

              <div>
                <label className="text-sm text-slate-300 block mb-1.5">通知渠道标识</label>
                <input
                  type="text"
                  value={config.notifyChannel}
                  onChange={(e) => setConfig((c) => ({ ...c, notifyChannel: e.target.value }))}
                  className="input-field font-mono text-sm"
                  placeholder="例如: qa-team, frontend-alerts"
                />
              </div>

              <div>
                <label className="text-sm text-slate-300 block mb-2.5">触发通知的风险等级</label>
                <div className="flex flex-wrap gap-2">
                  {RISK_LEVELS.map((l) => {
                    const active = config.triggerOnRiskLevels.includes(l.key);
                    return (
                      <button
                        key={l.key}
                        onClick={() => toggleRisk(l.key)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all ${
                          active
                            ? l.className + ' ring-1 ring-offset-0'
                            : 'bg-slate-800/40 text-slate-500 hover:text-slate-300 border border-slate-750'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        {l.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {testResult && (
                <div
                  className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
                    testResult.ok
                      ? 'bg-accent-green/10 text-accent-green border border-accent-green/20'
                      : 'bg-accent-red/10 text-accent-red border border-accent-red/20'
                  }`}
                >
                  {testResult.ok ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  {testResult.msg}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={handleTest}
                  disabled={testing}
                  className="btn-ghost flex items-center gap-1.5 text-sm disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {testing ? '发送中...' : '发送测试消息'}
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="btn-primary flex items-center gap-1.5 text-sm disabled:opacity-50"
                >
                  {savedTip ? <Check className="w-4 h-4" /> : <SettingsIcon className="w-4 h-4" />}
                  {savedTip ? '已保存' : saving ? '保存中...' : '保存配置'}
                </button>
              </div>
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="section-title mb-4 flex items-center gap-2">
              <Bell className="w-4 h-4 text-accent-orange" />
              飞书消息预览
            </h3>
            <div className="max-w-md mx-auto">
              <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
                <div className="bg-gradient-to-r from-accent-red/20 to-accent-orange/20 px-4 py-3 border-b border-slate-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-accent-orange" />
                  <span className="text-sm font-medium text-white">⚠️ 浏览器兼容性预警 - Chrome 85</span>
                </div>
                <div className="p-4 space-y-3 text-sm">
                  <div className="text-slate-300 leading-relaxed">
                    <div><span className="text-slate-500">项目:</span> legacy-admin</div>
                    <div><span className="text-slate-500">页面:</span> /dashboard</div>
                    <div><span className="text-slate-500">浏览器:</span> Chrome 85 (Windows)</div>
                  </div>
                  <div className="py-2 border-y border-slate-800/60">
                    <div className="text-slate-400 mb-1.5">风险概览</div>
                    <div className="flex gap-2">
                      <span className="chip chip-high text-[11px]">🔴 高风险: 5</span>
                      <span className="chip chip-medium text-[11px]">🟠 中风险: 3</span>
                      <span className="chip chip-low text-[11px]">🔵 低风险: 2</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 mb-1.5">主要风险项</div>
                    <div className="text-xs text-slate-300 space-y-1 font-mono">
                      <div>- [高风险] CSS Container Queries: 不被支持</div>
                      <div>- [高风险] ES Optional Chaining: 不被支持</div>
                      <div>- [中风险] CSS :has() Selector: 不被支持</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-800/60">
                    检测时间: {new Date().toLocaleString('zh-CN')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="glass-card p-5">
            <h3 className="section-title mb-4 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-accent-red" />
              通知策略
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-start justify-between gap-3 p-3 bg-slate-850/40 rounded-lg">
                <div>
                  <div className="text-white text-sm font-medium">高风险即时通知</div>
                  <div className="text-xs text-slate-500 mt-0.5">检测到高风险项时立即推送</div>
                </div>
                <ToggleRight className="w-8 h-5 text-accent-green shrink-0 mt-0.5" />
              </div>
              <div className="flex items-start justify-between gap-3 p-3 bg-slate-850/40 rounded-lg">
                <div>
                  <div className="text-white text-sm font-medium">同类风险聚合</div>
                  <div className="text-xs text-slate-500 mt-0.5">30分钟内相同风险合并通知</div>
                </div>
                <ToggleRight className="w-8 h-5 text-accent-green shrink-0 mt-0.5" />
              </div>
              <div className="flex items-start justify-between gap-3 p-3 bg-slate-850/40 rounded-lg">
                <div>
                  <div className="text-white text-sm font-medium">夜间静默</div>
                  <div className="text-xs text-slate-500 mt-0.5">22:00 - 09:00 不推送通知</div>
                </div>
                <ToggleLeft className="w-8 h-5 text-slate-600 shrink-0 mt-0.5" />
              </div>
              <div className="flex items-start justify-between gap-3 p-3 bg-slate-850/40 rounded-lg">
                <div>
                  <div className="text-white text-sm font-medium">日报汇总</div>
                  <div className="text-xs text-slate-500 mt-0.5">每日 18:00 汇总推送检测报告</div>
                </div>
                <ToggleLeft className="w-8 h-5 text-slate-600 shrink-0 mt-0.5" />
              </div>
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="section-title mb-4">系统信息</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">平台版本</span>
                <span className="font-mono text-slate-200">v1.0.0</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">检测项数量</span>
                <span className="font-mono text-slate-200">54 项</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">支持浏览器</span>
                <span className="font-mono text-slate-200">Chrome / Firefox / Safari / Edge</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">数据库状态</span>
                <span className="chip chip-success text-[10px]">已连接 (内存模式)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">最后配置更新</span>
                <span className="font-mono text-slate-200 text-xs">{new Date().toLocaleDateString('zh-CN')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
