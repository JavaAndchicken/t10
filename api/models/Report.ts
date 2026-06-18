import mongoose, { Schema, Document } from 'mongoose';
import type { CompatibilityRisk, RiskLevel } from '../../shared/types';

const CompatibilityRiskSchema = new Schema({
  featureKey: { type: String, required: true },
  featureName: { type: String, required: true },
  category: { type: String, enum: ['css', 'es', 'webapi'], required: true },
  riskLevel: { type: String, enum: ['high', 'medium', 'low', 'info'], required: true },
  description: { type: String, required: true },
  baselineSupport: { type: Boolean, required: true },
  currentSupport: { type: Boolean, required: true },
  affectedBrowsers: { type: [String], default: [] },
  fixSuggestion: { type: String },
  mdnUrl: { type: String },
}, { _id: false });

const RiskSummarySchema = new Schema({
  high: { type: Number, default: 0 },
  medium: { type: Number, default: 0 },
  low: { type: Number, default: 0 },
  info: { type: Number, default: 0 },
}, { _id: false });

export interface ReportDocument extends Document {
  projectName: string;
  pageUrl: string;
  fingerprint: mongoose.Types.ObjectId;
  baselineVersion: string;
  risks: CompatibilityRisk[];
  totalFeatures: number;
  supportedCount: number;
  partialCount: number;
  unsupportedCount: number;
  riskSummary: { high: number; medium: number; low: number; info: number };
  createdAt: Date;
}

const ReportSchema = new Schema<ReportDocument>({
  projectName: { type: String, default: 'default' },
  pageUrl: { type: String, required: true },
  fingerprint: { type: Schema.Types.ObjectId, ref: 'Fingerprint', required: true },
  baselineVersion: { type: String, required: true },
  risks: { type: [CompatibilityRiskSchema], required: true },
  totalFeatures: { type: Number, required: true },
  supportedCount: { type: Number, required: true },
  partialCount: { type: Number, default: 0 },
  unsupportedCount: { type: Number, required: true },
  riskSummary: { type: RiskSummarySchema, required: true },
  createdAt: { type: Date, default: Date.now, index: true },
});

ReportSchema.index({ createdAt: -1 });
ReportSchema.index({ projectName: 1, createdAt: -1 });

export const ReportModel = mongoose.model<ReportDocument>('Report', ReportSchema);
