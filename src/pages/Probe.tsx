import { useEffect, useState } from 'react';
import { Cpu, Copy, Check, Play, FileCode, Info, Download, ToggleLeft, ToggleRight } from 'lucide-react';
import { api } from '@/lib/api';
import type { ProbeFeatureConfig, FeatureCategory } from '../../shared/types';

const CATEGORIES: FeatureCategory[] = ['css', 'es', 'webapi'];

const CATEGORY_LABELS: Record<FeatureCategory, { label: string; color: string }> = {
  css: { label: 'CSS 属性', color: 'text-blue-400' },
  es: { label: 'ES 语法', color: 'text-purple-400' },
  webapi: { label: 'Web API', color: 'text-orange-400' },
};

export default function Probe() {
  const [features, setFeatures] = useState<ProbeFeatureConfig[]>([]);
  const [script, setScript] = useState('');
  const [copied, setCopied] = useState(false);
  const [projectName, setProjectName] = useState('legacy-admin');
  const [activeCat, setActiveCat] = useState<'all' | FeatureCategory>('all');

  useEffect(() => {
    api.getProbeConfig().then(setFeatures);
    api.getProbeScript().then(setScript);
  }, []);

  const toggleFeature = (key: string) => {
    setFeatures((fs) => fs.map((f) => (f.key === key ? { ...f, enabled: !f.enabled } : f)));
  };

  const toggleCategory = (cat: FeatureCategory, enabled: boolean) => {
    setFeatures((fs) => fs.map((f) => (f.category === cat ? { ...f, enabled } : f)));
  };

  const handleCopy = async () => {
    const processed = script
      .replace("projectName:'default'", `projectName:'${projectName}'`)
      .replace("endpoint:(window.location.origin||'')+'/api/fingerprint/upload'", "endpoint:BACKEND_URL+'/api/fingerprint/upload'");
    await navigator.clipboard.writeText(processed);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const processed = script
      .replace("projectName:'default'", `projectName:'${projectName}'`);
    const blob = new Blob([processed], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'browser-compass-probe.js';
    a.click();
    URL.revokeObjectURL(url);
  };

  const runLiveDemo = () => {
    try {
      eval(script);
      setTimeout(() => {
        const fp = (window as any).__BROWSER_FINGERPRINT__;
        if (fp) {
          alert(`采集成功！\n浏览器: ${fp.browserName} ${fp.browserVersion}\n检测项: ${fp.features.length}\n指纹: ${fp.fingerprintHash.slice(0, 16)}...`);
        } else {
          alert('正在采集中，请稍候再试...');
        }
      }, 500);
    } catch (e) {
      alert('探针执行错误: ' + (e as Error).message);
    }
  };

  const filtered = activeCat === 'all' ? features : features.filter((f) => f.category === activeCat);
  const enabledCount = features.filter((f) => f.enabled).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">探针脚本</h1>
        <p className="text-sm text-slate-400 mt-1">生成并配置浏览器兼容性检测探针，嵌入被测页面自动采集指纹</p>
      </div>

      <div className="grid grid-cols-5 gap-5">
        <div className="col-span-2 space-y-5">
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title flex items-center gap-2">
                <FileCode className="w-4 h-4 text-brand-400" />
                检测项配置
              </h3>
              <span className="chip chip-info text-xs">已启用 {enabledCount} / {features.length}</span>
            </div>

            <div className="mb-3">
              <label className="text-xs text-slate-400 block mb-1.5">项目名称</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="input-field font-mono text-sm"
                placeholder="项目标识"
              />
            </div>

            <div className="flex items-center gap-1 mb-3 border-b border-slate-800/60 pb-2">
              <button
                onClick={() => setActiveCat('all')}
                className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                  activeCat === 'all' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                全部
              </button>
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setActiveCat(c)}
                  className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                    activeCat === c ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {CATEGORY_LABELS[c].label}
                </button>
              ))}
            </div>

            <div className="max-h-[480px] overflow-auto pr-1 space-y-1">
              {activeCat === 'all' &&
                CATEGORIES.map((cat) => {
                  const catItems = features.filter((f) => f.category === cat);
                  const allEnabled = catItems.every((f) => f.enabled);
                  return (
                    <div key={cat} className="mb-2">
                      <div className="flex items-center justify-between px-2 py-1.5 bg-slate-850/60 rounded-md">
                        <span className={`text-xs font-medium ${CATEGORY_LABELS[cat].color}`}>
                          {CATEGORY_LABELS[cat].label}
                        </span>
                        <button
                          onClick={() => toggleCategory(cat, !allEnabled)}
                          className="text-slate-500 hover:text-white transition-colors"
                        >
                          {allEnabled ? (
                            <ToggleRight className="w-4 h-4 text-accent-green" />
                          ) : (
                            <ToggleLeft className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              {filtered.map((f) => (
                <div
                  key={f.key}
                  onClick={() => toggleFeature(f.key)}
                  className="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-slate-800/40 cursor-pointer transition-colors group"
                >
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                      f.enabled
                        ? 'bg-brand-500 border-brand-500'
                        : 'border-slate-600 group-hover:border-slate-500'
                    }`}
                  >
                    {f.enabled && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white">{f.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{f.description}</div>
                  </div>
                  <span className={`text-[10px] font-mono ${CATEGORY_LABELS[f.category].color}`}>
                    {f.category}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-span-3 space-y-5">
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title flex items-center gap-2">
                <Cpu className="w-4 h-4 text-accent-purple" />
                探针脚本代码
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={runLiveDemo}
                  className="btn-ghost flex items-center gap-1.5 text-xs"
                >
                  <Play className="w-3.5 h-3.5" /> 本地测试运行
                </button>
                <button
                  onClick={handleDownload}
                  className="btn-ghost flex items-center gap-1.5 text-xs"
                >
                  <Download className="w-3.5 h-3.5" /> 下载 JS
                </button>
                <button
                  onClick={handleCopy}
                  className="btn-primary flex items-center gap-1.5 text-xs"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? '已复制' : '复制代码'}
                </button>
              </div>
            </div>

            <div className="glass-card !bg-slate-950 p-0 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-900/60">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-red-500/70" />
                    <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
                    <span className="w-3 h-3 rounded-full bg-green-500/70" />
                  </div>
                  <span className="text-xs font-mono text-slate-500 ml-2">browser-compass-probe.js</span>
                </div>
                <span className="text-[10px] text-slate-600 font-mono">{(script.length / 1024).toFixed(1)} KB</span>
              </div>
              <pre className="p-4 text-[11px] text-slate-300 font-mono overflow-auto max-h-[500px] leading-relaxed">
                <code>{script}</code>
              </pre>
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="section-title mb-3 flex items-center gap-2">
              <Info className="w-4 h-4 text-brand-400" />
              使用说明
            </h3>
            <div className="space-y-3 text-sm text-slate-300">
              <div className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center text-xs font-bold shrink-0">1</span>
                <p>将探针脚本通过 <code className="text-accent-cyan font-mono text-xs bg-slate-800/60 px-1.5 py-0.5 rounded">{`<script>`}</code> 标签嵌入被测页面底部</p>
              </div>
              <div className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center text-xs font-bold shrink-0">2</span>
                <p>脚本会在页面加载后自动运行，采集浏览器兼容性特征并生成指纹</p>
              </div>
              <div className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center text-xs font-bold shrink-0">3</span>
                <p>指纹通过 <code className="text-accent-cyan font-mono text-xs bg-slate-800/60 px-1.5 py-0.5 rounded">sendBeacon</code> 异步上传到后端，不阻塞页面渲染</p>
              </div>
              <div className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center text-xs font-bold shrink-0">4</span>
                <p>检测完成后会触发 <code className="text-accent-cyan font-mono text-xs bg-slate-800/60 px-1.5 py-0.5 rounded">fingerprint-ready</code> 事件，指纹数据挂载在 <code className="text-accent-cyan font-mono text-xs bg-slate-800/60 px-1.5 py-0.5 rounded">window.__BROWSER_FINGERPRINT__</code></p>
              </div>
            </div>

            <div className="mt-5 p-4 bg-slate-950 border border-slate-800 rounded-lg">
              <div className="text-xs text-slate-500 mb-2">嵌入示例：</div>
              <pre className="text-[11px] text-slate-300 font-mono overflow-auto">
{`<!-- 在 </body> 前添加 -->
<script src="/path/to/browser-compass-probe.js" defer></script>

<!-- 或直接内联 -->
<script>
  // 粘贴探针代码
</script>`}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
