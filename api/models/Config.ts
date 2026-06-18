import mongoose, { Schema, Document } from 'mongoose';
import type { BaselineConfig, WebhookConfig, RiskLevel } from '../../shared/types';

export interface ConfigDocument extends Document {
  baselineConfig: BaselineConfig;
  webhookConfig: WebhookConfig;
  updatedAt: Date;
}

const BaselineConfigSchema = new Schema({
  chrome: { type: String, required: true },
  firefox: { type: String, required: true },
  safari: { type: String, required: true },
  edge: { type: String, required: true },
  updatedAt: { type: Date },
}, { _id: false });

const WebhookConfigSchema = new Schema({
  enabled: { type: Boolean, default: false },
  feishuWebhookUrl: { type: String, default: '' },
  triggerOnRiskLevels: { type: [String], enum: ['high', 'medium', 'low', 'info'], default: ['high', 'medium'] },
  notifyChannel: { type: String, default: 'qa-team' },
}, { _id: false });

const ConfigSchema = new Schema<ConfigDocument>({
  baselineConfig: { type: BaselineConfigSchema, required: true },
  webhookConfig: { type: WebhookConfigSchema, required: true },
  updatedAt: { type: Date, default: Date.now },
});

export const ConfigModel = mongoose.model<ConfigDocument>('Config', ConfigSchema);
