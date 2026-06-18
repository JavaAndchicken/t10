import { create } from 'zustand';
import type { OverviewStats, BaselineConfig, WebhookConfig } from '../../shared/types';

interface AppState {
  overviewStats: OverviewStats | null;
  baselineConfig: BaselineConfig | null;
  webhookConfig: WebhookConfig | null;
  loading: Record<string, boolean>;
  setLoading: (key: string, value: boolean) => void;
  setOverviewStats: (stats: OverviewStats) => void;
  setBaselineConfig: (cfg: BaselineConfig) => void;
  setWebhookConfig: (cfg: WebhookConfig) => void;
}

export const useAppStore = create<AppState>((set) => ({
  overviewStats: null,
  baselineConfig: null,
  webhookConfig: null,
  loading: {},
  setLoading: (key, value) => set((s) => ({ loading: { ...s.loading, [key]: value } })),
  setOverviewStats: (stats) => set({ overviewStats: stats }),
  setBaselineConfig: (cfg) => set({ baselineConfig: cfg }),
  setWebhookConfig: (cfg) => set({ webhookConfig: cfg }),
}));
