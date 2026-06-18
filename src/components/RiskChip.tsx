import type { RiskLevel } from '../../shared/types';
import { AlertTriangle, AlertCircle, Info, CheckCircle } from 'lucide-react';

export const riskConfig: Record<RiskLevel, { label: string; className: string; icon: any; color: string }> = {
  high: { label: '高风险', className: 'chip-high', icon: AlertTriangle, color: '#EF4444' },
  medium: { label: '中风险', className: 'chip-medium', icon: AlertCircle, color: '#F97316' },
  low: { label: '低风险', className: 'chip-low', icon: Info, color: '#3B82F6' },
  info: { label: '提示', className: 'chip-info', icon: CheckCircle, color: '#64748B' },
};

export function RiskChip({ level }: { level: RiskLevel }) {
  const cfg = riskConfig[level];
  const Icon = cfg.icon;
  return (
    <span className={`chip ${cfg.className}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getBrowserColor(name: string) {
  const colors: Record<string, string> = {
    Chrome: '#4285F4',
    Firefox: '#FF7139',
    Safari: '#000000',
    Edge: '#0078D4',
    Opera: '#FF1B2D',
  };
  return colors[name] || '#64748B';
}
