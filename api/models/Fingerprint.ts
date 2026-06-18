import mongoose, { Schema, Document } from 'mongoose';
import type { FeatureCheck } from '../../shared/types';

const FeatureCheckSchema = new Schema({
  key: { type: String, required: true },
  name: { type: String, required: true },
  category: { type: String, enum: ['css', 'es', 'webapi'], required: true },
  supported: { type: Boolean, required: true },
  partialSupport: { type: Boolean, default: false },
  notes: { type: String },
}, { _id: false });

export interface FingerprintDocument extends Document {
  browserName: string;
  browserVersion: string;
  osName: string;
  osVersion: string;
  userAgent: string;
  screenWidth: number;
  screenHeight: number;
  devicePixelRatio: number;
  features: FeatureCheck[];
  fingerprintHash: string;
  isLibraryEntry?: boolean;
  createdAt: Date;
}

const FingerprintSchema = new Schema<FingerprintDocument>({
  browserName: { type: String, required: true, index: true },
  browserVersion: { type: String, required: true, index: true },
  osName: { type: String, required: true },
  osVersion: { type: String },
  userAgent: { type: String },
  screenWidth: { type: Number },
  screenHeight: { type: Number },
  devicePixelRatio: { type: Number },
  features: { type: [FeatureCheckSchema], required: true },
  fingerprintHash: { type: String, required: true, unique: true },
  isLibraryEntry: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now, index: true },
});

FingerprintSchema.index({ browserName: 1, browserVersion: 1, osName: 1 }, { unique: true, partialFilterExpression: { isLibraryEntry: true } });

export const FingerprintModel = mongoose.model<FingerprintDocument>('Fingerprint', FingerprintSchema);
