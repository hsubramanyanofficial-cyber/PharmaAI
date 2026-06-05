/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'patient' | 'pharmacist' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
  specialty?: string;      // Optional for Pharmacists
  registryId?: string;     // Optional for Pharmacists
  avatarUrl?: string;
}

export interface Manufacturer {
  id: string;
  name: string;
  country: string;
  licenseNumber: string;
  rating: number; // 0-5
  contactEmail: string;
  isVerified: boolean;
}

export interface Medicine {
  id: string;
  name: string;
  genericName?: string;
  manufacturerId: string;
  manufacturerName: string;
  description: string;
  batchPattern: string; // Ex: Lot-2026-[A-Z]{3}
  qrTemplate: string;  // Ex: pgai://verify?id=...
  isDiscontinued: boolean;
}

export type RiskLevel = 'genuine' | 'low' | 'medium' | 'high' | 'critical';

export interface Verification {
  id: string;
  userId?: string; // Optional for anonymous scans
  userEmail?: string;
  medicineName: string;
  manufacturerName: string;
  batchNumber: string;
  expiryDate: string;
  scanType: 'qr' | 'barcode' | 'manual' | 'package_analysis';
  scannedAt: string;
  authenticityScore: number; // 0 - 100
  riskLevel: RiskLevel;
  extractedDetails?: {
    medicineName?: string;
    manufacturer?: string;
    batchNumber?: string;
    expiryDate?: string;
    productionDate?: string;
    ocrExtractedRaw?: string;
  };
  imageAnalysisResult?: {
    packagingQuality?: 'excellent' | 'good' | 'poor' | 'questionable';
    printingErrors?: string[];
    logoConsistency?: 'perfect' | 'suspicious' | 'distorted';
    tamperIndicators?: string[];
    sealIntegrity?: 'intact' | 'broken' | 'missing' | 'suspicious';
    purityVerification?: string;
  };
  issuesFound: string[];
  recommendations: string[];
}

export type ReportStatus = 'pending' | 'investigating' | 'resolved';

export interface Report {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  medicineName: string;
  manufacturer: string;
  batchNumber: string;
  pharmacyName: string;
  pharmacyAddress: string;
  images: string[]; // base64 payload strings
  comments: string;
  status: ReportStatus;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string; // 'all' or specific user ID
  title: string;
  message: string;
  type: 'alert' | 'info' | 'success';
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId?: string;
  userEmail?: string;
  action: string;
  timestamp: string;
  details: string;
}

/**
 * Interface representing the backend database structure
 */
export interface DatabaseSchema {
  users: Record<string, User & { passwordHash: string }>;
  manufacturers: Record<string, Manufacturer>;
  medicines: Record<string, Medicine>;
  verifications: Record<string, Verification>;
  reports: Record<string, Report>;
  notifications: Record<string, Notification>;
  auditLogs: AuditLog[];
}
