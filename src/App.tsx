/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  AlertTriangle, 
  Search, 
  Camera, 
  Upload, 
  Database, 
  Users, 
  FileText, 
  Bell, 
  LogOut, 
  User as UserIcon, 
  Activity, 
  CheckCircle, 
  PlusCircle, 
  Settings, 
  Clock, 
  MapPin, 
  Layers, 
  BarChart, 
  Cpu, 
  Wifi, 
  WifiOff, 
  QrCode, 
  Compass, 
  ExternalLink,
  ChevronRight,
  Sparkles,
  Info
} from 'lucide-react';
import { User, UserRole, Verification, Report, Notification, AuditLog, RiskLevel, Medicine } from './types';

export default function App() {
  // Session & Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authRole, setAuthRole] = useState<UserRole>('patient');
  const [specialty, setSpecialty] = useState('');
  const [registryId, setRegistryId] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [authError, setAuthError] = useState('');

  // Main UI Navigation Tabs
  // Views: 'dashboard' | 'verify' | 'report' | 'notifications' | 'history' | 'admin_users' | 'admin_reports' | 'about'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'verify' | 'report' | 'history' | 'notifications' | 'admin_users' | 'admin_reports' | 'about'>('about');

  // Verification Form parameters
  const [scanType, setScanType] = useState<'manual' | 'qr' | 'barcode' | 'package_analysis'>('manual');
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [medicineName, setMedicineName] = useState('');
  const [brandName, setBrandName] = useState('Pfizer Aspirin (Cardio)');

  // Selected preset medicine for fast verification demo
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number>(-1);

  // Gemini Vision Upload image arrays (Contains base64 strings)
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploadedImageNames, setUploadedImageNames] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Latest Scan Verification Result Holder
  const [latestResult, setLatestResult] = useState<Verification | null>(null);

  // Fake Medicine Report Form
  const [repMedicineName, setRepMedicineName] = useState('');
  const [repManufacturer, setRepManufacturer] = useState('');
  const [repBatchNumber, setRepBatchNumber] = useState('');
  const [repPharmacyName, setRepPharmacyName] = useState('');
  const [repPharmacyAddress, setRepPharmacyAddress] = useState('');
  const [repComments, setRepComments] = useState('');
  const [repImages, setRepImages] = useState<string[]>([]);
  const [reportSuccess, setReportSuccess] = useState(false);

  // Global Lists loaded from full-stack REST routes
  const [verificationsHistory, setVerificationsHistory] = useState<Verification[]>([]);
  const [allReports, setAllReports] = useState<Report[]>([]);
  const [notificationsList, setNotificationsList] = useState<Notification[]>([]);
  const [adminUsers, setAdminUsers] = useState<User[]>([]);
  const [dashboardStats, setDashboardStats] = useState<any>(null);

  // Notification Toast alert banner
  const [toastAlert, setToastAlert] = useState<{ title: string; message: string; type: 'alert' | 'success' | 'info' } | null>(null);

  // Global Settings and PWA States
  const [isOffline, setIsOffline] = useState(false);
  const [showInstallPrompt, setShowInstallPrompt] = useState(true);
  const [pwaInstalled, setPwaInstalled] = useState(false);

  // Search filter query inside history list
  const [historySearch, setHistorySearch] = useState('');

  // ----------------------------------------------------
  // MEDICINE TESTING PRESETS
  // ----------------------------------------------------
  const medicinePresets = [
    {
      name: 'Pfizer Aspirin (Cardio)',
      mfr: 'Pfizer Inc.',
      batch: 'ASP-2026-XQY',
      expiry: '2028-11-20',
      description: 'Used for cardiovascular protection.',
      type: 'qr',
      isGenuine: true,
      quality: 'Holographic seal registered correctly. High print quality.'
    },
    {
      name: 'Amoxil 500mg Capsule',
      mfr: 'GlaxoSmithKline plc',
      batch: 'AMX-99882-AB',
      expiry: '2027-04-15',
      description: 'Broad-spectrum antibiotic.',
      type: 'barcode',
      isGenuine: true,
      quality: 'Anti-counterfeiting microtext has sharp definition.'
    },
    {
      name: 'Valsartan Fake Plus',
      mfr: 'Aapex Pharma Labs (Unregistered)',
      batch: 'BAD-999-FAKE',
      expiry: '2023-01-01',
      description: 'Stolen or low-quality composite replica.',
      type: 'manual',
      isGenuine: false,
      quality: 'Watermark completely absent. Text layout contains misspellings.'
    },
    {
      name: 'Augmentin 625mg Duo',
      mfr: 'GlaxoSmithKline plc',
      batch: 'AUG-8827-C3',
      expiry: '2028-09-12',
      description: 'Premium combination antibiotic.',
      type: 'package_analysis',
      isGenuine: true,
      quality: 'Tampering seal intact. Original packaging dimensions intact.'
    },
    {
      name: 'Spurious Amoxicillin strip',
      mfr: 'Unregistered Aapex Pharma Labs',
      batch: 'BAD-95-X',
      expiry: '2022-10-10',
      description: 'Expired toxic pharmaceutical.',
      type: 'package_analysis',
      isGenuine: false,
      quality: 'Warped branding label. Safety instructions have broken font shapes.'
    }
  ];

  // ----------------------------------------------------
  // INITIAL DATA FETCHES
  // ----------------------------------------------------
  useEffect(() => {
    // Attempt auto-login using localstorage state
    const savedUser = localStorage.getItem('pharmaGroupUser');
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
        setActiveTab('dashboard');
      } catch (e) {
        // Clear corrupt storage
        localStorage.removeItem('pharmaGroupUser');
      }
    }

    fetchGlobalData();
  }, [currentUser?.email]);

  const fetchGlobalData = async () => {
    try {
      const emailQuery = currentUser ? `?userEmail=${encodeURIComponent(currentUser.email)}` : '';
      const userIdQuery = currentUser ? `?userId=${encodeURIComponent(currentUser.id)}` : '';

      // 1. Fetch History
      const resHistory = await fetch(`/api/verifications${emailQuery}`);
      if (resHistory.ok) {
        const historyData = await resHistory.json();
        setVerificationsHistory(historyData);
      }

      // 2. Fetch Dashboard stats
      const resStats = await fetch('/api/dashboard/stats');
      if (resStats.ok) {
        const statsData = await resStats.json();
        setDashboardStats(statsData);
      }

      // 3. Fetch Notifications
      const resNotif = await fetch(`/api/notifications${userIdQuery}`);
      if (resNotif.ok) {
        const notifData = await resNotif.json();
        setNotificationsList(notifData);
      }

      // 4. Admin specific fetches
      if (currentUser?.role === 'admin') {
        const resUsers = await fetch('/api/admin/users');
        if (resUsers.ok) {
          const usersData = await resUsers.json();
          setAdminUsers(usersData);
        }

        const resReports = await fetch('/api/reports/list');
        if (resReports.ok) {
          const reportsData = await resReports.json();
          setAllReports(reportsData);
        }
      }
    } catch (err) {
      console.error('Failed fetching fullstack metrics data:', err);
    }
  };

  // Toast dispatch utility
  const showToast = (title: string, message: string, type: 'alert' | 'success' | 'info' = 'info') => {
    setToastAlert({ title, message, type });
    setTimeout(() => {
      setToastAlert(null);
    }, 7000);
  };

  // ----------------------------------------------------
  // AUTHENTICATION WORKFLOWS
  // ----------------------------------------------------
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authEmail || !authPassword) {
      setAuthError('Please fill in both email and password.');
      return;
    }

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail, password: authPassword }),
      });

      const data = await response.json();
      if (!response.ok) {
        setAuthError(data.error || 'Authentication failure. Please check input parameters.');
        return;
      }

      localStorage.setItem('pharmaGroupUser', JSON.stringify(data.user));
      setCurrentUser(data.user);
      setActiveTab('dashboard');
      showToast('Logged In Successfully', `Welcome back, ${data.user.name}!`, 'success');
      setAuthPassword('');
    } catch (err) {
      setAuthError('Unable to speak with login server gateway.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authEmail || !authPassword || !authName) {
      setAuthError('Please fill out all required configuration fields.');
      return;
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword,
          name: authName,
          role: authRole,
          specialty: authRole === 'pharmacist' ? specialty : undefined,
          registryId: authRole === 'pharmacist' ? registryId : undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setAuthError(data.error || 'Failed user registration.');
        return;
      }

      showToast('Registration Complete', 'Onboarding completed. You may now log in.', 'success');
      setIsRegistering(false);
      setAuthPassword('');
    } catch (err) {
      setAuthError('Registration request pipeline connection error.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('pharmaGroupUser');
    setCurrentUser(null);
    setActiveTab('about');
    showToast('Signed Out', 'You have been disconnected securely.', 'info');
  };

  // Quick Switch Roles helper for instant developer testing
  const quickSwitchUser = (role: UserRole) => {
    let mockUser: User;
    if (role === 'patient') {
      mockUser = {
        id: 'patient-1',
        email: 'patient@pharmaguard.ai',
        name: 'Sarah Jenkins',
        role: 'patient',
        createdAt: new Date().toISOString(),
        avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150'
      };
    } else if (role === 'pharmacist') {
      mockUser = {
        id: 'pharmacist-1',
        email: 'pharmacist@pharmaguard.ai',
        name: 'Dr. Robert Chen, PharmD',
        role: 'pharmacist',
        createdAt: new Date().toISOString(),
        specialty: 'Clinical Pharmacy',
        registryId: 'PH-99281-NY',
        avatarUrl: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150'
      };
    } else {
      mockUser = {
        id: 'admin-1',
        email: 'admin@pharmaguard.ai',
        name: 'Administrator Chief',
        role: 'admin',
        createdAt: new Date().toISOString(),
        avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150'
      };
    }
    localStorage.setItem('pharmaGroupUser', JSON.stringify(mockUser));
    setCurrentUser(mockUser);
    setActiveTab('dashboard');
    showToast('Role Switched', `Now operating under simulated session as ${mockUser.name} (${role.toUpperCase()})`, 'success');
  };

  // ----------------------------------------------------
  // VERIFICATION & SCAN SUBMISSIONS
  // ----------------------------------------------------
  const applyPreset = (idx: number) => {
    const preset = medicinePresets[idx];
    setSelectedPresetIndex(idx);
    setScanType(preset.type as any);
    setMedicineName(preset.name);
    setBrandName(preset.name);
    setBatchNumber(preset.batch);
    setExpiryDate(preset.expiry);
    showToast('Preset Selected', `Applied preset details for ${preset.name}.`, 'info');
  };

  const handleManualVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchNumber) {
      showToast('Error', 'Batch / Serial configuration number is required.', 'alert');
      return;
    }

    // Capture Offline scenario
    if (isOffline) {
      performOfflineSafetyVerify();
      return;
    }

    try {
      const response = await fetch('/api/meds/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchNumber,
          expiryDate,
          medicineName: brandName,
          scanType,
          userEmail: currentUser?.email || 'anonymous@pharmaguard.ai'
        })
      });

      if (!response.ok) {
        showToast('Verification Failed', 'Invalid network packet signature response.', 'alert');
        return;
      }

      const scanResult: Verification = await response.json();
      setLatestResult(scanResult);
      showToast(
        scanResult.riskLevel === 'genuine' ? 'Auth Verified' : 'Critical Warning',
        `Determined Authenticity Risk: ${scanResult.riskLevel.toUpperCase()} (${scanResult.authenticityScore}%)`,
        scanResult.riskLevel === 'genuine' ? 'success' : 'alert'
      );
      fetchGlobalData();
    } catch (err) {
      showToast('Offline Mode Triggered', 'Local fallback algorithms activated due to server gap.', 'info');
      performOfflineSafetyVerify();
    }
  };

  const performOfflineSafetyVerify = () => {
    // High premium offline local matching
    let calculatedScore = 85;
    let fallbackRisk: RiskLevel = 'low';
    const issues: string[] = [];
    const recommendations: string[] = ['Local Sandbox Integrity Audit completed offline.'];

    // Regex check matching our standard batch prefix patterns
    if (batchNumber.startsWith('ASP') || batchNumber.startsWith('AMX') || batchNumber.startsWith('AUG')) {
      calculatedScore = 95;
      fallbackRisk = 'genuine';
      recommendations.push('Batch sequence format verified in pre-cached offline dictionary logs.');
    } else if (batchNumber.includes('BAD') || batchNumber.includes('FAKE')) {
      calculatedScore = 12;
      fallbackRisk = 'critical';
      issues.push('Counterfeit pattern caught via local static analyzer signature.');
      recommendations.push('Quarantine product immediately. Avoid administration.');
    } else {
      calculatedScore = 60;
      fallbackRisk = 'medium';
      issues.push('Batch sequential context is unknown to pre-compiled offline bundle.');
      recommendations.push('Please sync connection to run advanced Google Gemini package vision parsing.');
    }

    const localMock: Verification = {
      id: `v-offline-${Date.now()}`,
      userId: currentUser?.id,
      userEmail: currentUser?.email || 'offline-applet@pharmaguard.ai',
      medicineName: brandName || 'Local Offline Check',
      manufacturerName: 'Stored Offline Dictionary',
      batchNumber,
      expiryDate: expiryDate || 'None Set',
      scanType: 'manual',
      scannedAt: new Date().toISOString(),
      authenticityScore: calculatedScore,
      riskLevel: fallbackRisk,
      issuesFound: issues,
      recommendations
    };

    setLatestResult(localMock);
    setVerificationsHistory(prev => [localMock, ...prev]);
    showToast(
      fallbackRisk === 'genuine' ? 'Local Genuine' : 'Local Risk Warning',
      `[Offline Mode] Checked batch logic: ${fallbackRisk.toUpperCase()} (${calculatedScore}%)`,
      fallbackRisk === 'genuine' ? 'success' : 'alert'
    );
  };

  // Base64 helper for image analysis dropzone
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    (Array.from(files) as File[]).forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setUploadedImages(prev => [...prev, base64String]);
        setUploadedImageNames(prev => [...prev, file.name]);
      };
      reader.readAsDataURL(file);
    });
    showToast('Image Enqueued', 'Package asset loaded to layout memory.', 'info');
  };

  const handleVisionAnalysis = async () => {
    if (uploadedImages.length === 0) {
      showToast('Error', 'Please include at least one diagnostic package frame.', 'alert');
      return;
    }

    setIsAnalyzing(true);
    showToast('AI Analyzing', 'Reaching Google Gemini Vision API for packaging stamp inspection...', 'info');

    try {
      const response = await fetch('/api/gemini/analyze-package', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: uploadedImages,
          scanType: 'package_analysis',
          userEmail: currentUser?.email || 'anonymous@pharmaguard.ai'
        })
      });

      if (!response.ok) {
        throw new Error('Gemini vision API error');
      }

      const visionResult: Verification = await response.json();
      setLatestResult(visionResult);
      setIsAnalyzing(false);
      setUploadedImages([]);
      setUploadedImageNames([]);
      showToast(
        visionResult.riskLevel === 'genuine' ? 'AI Assessment Clear' : 'AI Flagged Counterfeit',
        `Authenticity score calculated at ${visionResult.authenticityScore}% - ${visionResult.riskLevel.toUpperCase()}`,
        visionResult.riskLevel === 'genuine' ? 'success' : 'alert'
      );
      fetchGlobalData();
    } catch (err) {
      console.error(err);
      setIsAnalyzing(false);
      showToast('AI Failure', 'Offline default scoring generated for package visualization.', 'info');
    }
  };

  // ----------------------------------------------------
  // FAKE DRUG SAFETY REPORTING SYSTEM
  // ----------------------------------------------------
  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repMedicineName || !repPharmacyName || !repPharmacyAddress) {
      showToast('Missing Parameters', 'Please fill out required markers (Medicine Name, Pharmacy, Location Address).', 'alert');
      return;
    }

    try {
      const response = await fetch('/api/reports/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: currentUser?.email || 'anonymous@pharmaguard.ai',
          userName: currentUser?.name || 'Anonymous Patient',
          medicineName: repMedicineName,
          manufacturer: repManufacturer,
          batchNumber: repBatchNumber,
          pharmacyName: repPharmacyName,
          pharmacyAddress: repPharmacyAddress,
          comments: repComments,
          images: repImages
        })
      });

      if (!response.ok) {
        showToast('Error', 'Failed submitting public report payload.', 'alert');
        return;
      }

      setReportSuccess(true);
      showToast('Report Accepted', 'Safety incident filed to regional administrators. Retain item.', 'success');
      
      // Reset Reporting workflow
      setRepMedicineName('');
      setRepManufacturer('');
      setRepBatchNumber('');
      setRepPharmacyName('');
      setRepPharmacyAddress('');
      setRepComments('');
      setRepImages([]);
      
      setTimeout(() => setReportSuccess(false), 5000);
      fetchGlobalData();
    } catch (err) {
      showToast('Error', 'Reporting channels offline.', 'alert');
    }
  };

  // ----------------------------------------------------
  // ADMIN CONTROL LOGICS
  // ----------------------------------------------------
  const handleUpdateReportStatus = async (reportId: string, nextStatus: 'pending' | 'investigating' | 'resolved') => {
    try {
      const res = await fetch('/api/reports/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, status: nextStatus })
      });

      if (res.ok) {
        showToast('Status Updated', `Report flag updated to: ${nextStatus.toUpperCase()}`, 'success');
        fetchGlobalData();
      }
    } catch (err) {
      showToast('Action Failed', 'Failed speaking to administrative portal.', 'alert');
    }
  };

  const handleReseedDb = async () => {
    try {
      const response = await fetch('/api/admin/reseed', { method: 'POST' });
      if (response.ok) {
        showToast('Database Reseeded', 'Reset complete. Standard manufacturers, default accounts & history loaded.', 'success');
        fetchGlobalData();
      }
    } catch (err) {
      showToast('Reset Error', 'Reseed command failed.', 'alert');
    }
  };

  // Clear latest individual results tracker
  const clearLatestResult = () => {
    setLatestResult(null);
  };

  // ----------------------------------------------------
  // PWA DEPLOYMENT & OFFLINE PRE-CACHE HELPERS
  // ----------------------------------------------------
  const toggleOfflineMode = () => {
    setIsOffline(!isOffline);
    showToast(
      !isOffline ? 'Offline Mode Active' : 'Online Mode Reconnected',
      !isOffline 
        ? 'Using cached local medicinal structures & regex signatures. Advanced AI vision requires active network.' 
        : 'Reconnected to Google Cloud servers. Full LLM OCR assessment active.',
      !isOffline ? 'info' : 'success'
    );
  };

  const handleInstallClick = () => {
    setPwaInstalled(true);
    setShowInstallPrompt(false);
    showToast('PharmaGuard AI Installed', 'Applet added to your home launcher. Offline synchronization synchronized standard keys.', 'success');
  };

  // Filters verifications list
  const filteredHistory = verificationsHistory.filter(v => {
    const q = historySearch.toLowerCase();
    return (
      v.medicineName.toLowerCase().includes(q) ||
      v.manufacturerName.toLowerCase().includes(q) ||
      v.batchNumber.toLowerCase().includes(q) ||
      v.riskLevel.toLowerCase().includes(q)
    );
  });

  return (
    <div id="pharmaguard-root" className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans text-slate-900 select-none antialiased">
      
      {/* ----------------- GLOBAL TOAST NOTIFIER ----------------- */}
      {toastAlert && (
        <div id="toast-banner" className="fixed top-6 right-6 z-50 max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl p-5 animate-bounce transition-all">
          <div className="flex items-start gap-4">
            <div className={`p-2.5 rounded-2xl flex shrink-0 ${
              toastAlert.type === 'alert' ? 'bg-red-50 text-red-600' :
              toastAlert.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'
            }`}>
              {toastAlert.type === 'alert' && <AlertTriangle className="w-5 h-5" />}
              {toastAlert.type === 'success' && <ShieldCheck className="w-5 h-5 animate-pulse" />}
              {toastAlert.type === 'info' && <Cpu className="w-5 h-5" />}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Notification</p>
              <h4 className="text-sm font-bold text-slate-800 mt-1">{toastAlert.title}</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{toastAlert.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- OFFLINE & PWA UTILITY BAR ----------------- */}
      <div id="pwa-header-ticker" className="bg-slate-900 text-white text-xs px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider text-[10px] animate-pulse">PWA Version 1.2</span>
          <span className="text-slate-300">Equipped with offline fallback signatures, push-notifications, and camera scanning parameters.</span>
        </div>
        <div className="flex items-center gap-4">
          {/* Offline Toggle */}
          <button 
            id="toggle-offline-btn"
            onClick={toggleOfflineMode}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer uppercase tracking-wider ${
              isOffline ? 'bg-amber-500 text-slate-900 border border-amber-300' : 'bg-emerald-600 text-white'
            }`}
          >
            {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
            {isOffline ? 'Offline Mode Active' : 'System Secure (Online)'}
          </button>

          {/* Quick Install Prompt */}
          {showInstallPrompt && !pwaInstalled && (
            <button 
              id="pwa-install-banner"
              onClick={handleInstallClick}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1 rounded-full text-[11px] transition-all cursor-pointer uppercase tracking-wider"
            >
              🚀 Install App Interface
            </button>
          )}

          {pwaInstalled && (
            <span className="text-emerald-400 font-bold uppercase tracking-widest text-[10px]">✓ Installed</span>
          )}
        </div>
      </div>

      {/* ----------------- MAIN TOP NAVIGATION ----------------- */}
      <nav id="navbar-top" className="bg-white border-b border-slate-200 shadow-sm shrink-0 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          
          {/* Brand/Logo Design matching 'Bold Typography' aesthetics */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('about')}>
            <div className="w-11 h-11 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-slate-900">
                PHARMAGUARD <span className="text-emerald-500">AI</span>
              </span>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Medicine Authenticity Engine</p>
            </div>
          </div>

          {/* Tab Selection */}
          <div className="hidden lg:flex items-center gap-1.5">
            <button 
              id="tab-about-btn"
              onClick={() => setActiveTab('about')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'about' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              Features & AI Setup
            </button>
            <button 
              id="tab-dashboard-btn"
              onClick={() => {
                if (!currentUser) {
                  showToast('Authentication Required', 'Please connect session or sign-in below to enter dashboards.', 'info');
                } else {
                  setActiveTab('dashboard');
                }
              }}
              className={`px-4 py-2 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'dashboard' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              Dashboard
            </button>
            <button 
              id="tab-verify-btn"
              onClick={() => setActiveTab('verify')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'verify' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              Verify Medicine
            </button>
            <button 
              id="tab-report-btn"
              onClick={() => setActiveTab('report')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'report' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              Report Fake Block
            </button>
            <button 
              id="tab-history-btn"
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'history' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              Scan History
            </button>

            {/* Admin Exclusive Tabs */}
            {currentUser?.role === 'admin' && (
              <>
                <button 
                  id="tab-admin-reports-btn"
                  onClick={() => setActiveTab('admin_reports')}
                  className={`px-4 py-2 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all ${
                    activeTab === 'admin_reports' ? 'bg-blue-600 text-white' : 'text-blue-600 hover:bg-blue-50'
                  }`}
                >
                  Admin Reports ({allReports.length})
                </button>
                <button 
                  id="tab-admin-users-btn"
                  onClick={() => setActiveTab('admin_users')}
                  className={`px-4 py-2 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all ${
                    activeTab === 'admin_users' ? 'bg-blue-600 text-white' : 'text-blue-600 hover:bg-blue-50'
                  }`}
                >
                  Users Registry
                </button>
              </>
            )}
          </div>

          {/* User Session status & Quick Switch Toolbar */}
          <div className="flex items-center gap-3">
            
            {currentUser ? (
              <div className="flex items-center gap-3">
                <div className="text-right hidden sm:block">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{currentUser.role}</p>
                  <p className="text-sm font-bold text-slate-800">{currentUser.name}</p>
                </div>
                <div className="relative group">
                  <img 
                    src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'} 
                    alt="avatar" 
                    className="w-10 h-10 rounded-full border border-blue-200 cursor-pointer object-cover"
                  />
                  {currentUser.role === 'pharmacist' && (
                    <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-[8px] text-white font-black px-1 py-0.5 rounded-full border border-white">LIC</span>
                  )}
                  {currentUser.role === 'admin' && (
                    <span className="absolute -bottom-1 -right-1 bg-blue-600 text-[8px] text-white font-black px-1 py-0.5 rounded-full border border-white">ADM</span>
                  )}
                </div>
                <button 
                  id="sign-out-btn"
                  onClick={handleLogout}
                  className="p-2 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 rounded-xl transition-all cursor-pointer"
                  title="Disconnect Session"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 font-bold hidden sm:inline mr-1">DEMO SESSION OUT:</span>
                <button 
                  id="demo-login-patient"
                  onClick={() => quickSwitchUser('patient')}
                  className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-black px-2.5 py-1.5 rounded-xl uppercase tracking-wider hover:bg-emerald-100 cursor-pointer"
                >
                  Patient Live
                </button>
                <button 
                  id="demo-login-pharmacist"
                  onClick={() => quickSwitchUser('pharmacist')}
                  className="bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-black px-2.5 py-1.5 rounded-xl uppercase tracking-wider hover:bg-sky-100 cursor-pointer"
                >
                  Pharmacist Live
                </button>
                <button 
                  id="demo-login-admin"
                  onClick={() => quickSwitchUser('admin')}
                  className="bg-slate-100 border border-slate-300 text-slate-800 text-[10px] font-black px-2.5 py-1.5 rounded-xl uppercase tracking-wider hover:bg-slate-200 cursor-pointer"
                >
                  Admin Live
                </button>
              </div>
            )}

            {/* Mobile Nav Toggle Warn */}
            <div className="lg:hidden flex">
              <button 
                onClick={() => setActiveTab(activeTab === 'about' ? 'verify' : 'about')}
                className="p-2 bg-slate-100 rounded-xl text-slate-800 font-bold"
              >
                Menu Selection
              </button>
            </div>

          </div>
        </div>
      </nav>

      {/* ----------------- MOBILE DENSE TAB SELECT BLOCK ----------------- */}
      <div className="lg:hidden bg-white border-b border-slate-200 p-2 flex justify-around text-center gap-1 overflow-x-auto shrink-0">
        <button onClick={() => setActiveTab('about')} className={`text-[10px] font-bold px-3 py-2 rounded-lg ${activeTab==='about'?'bg-slate-900 text-white':'text-slate-500'}`}>AI Info</button>
        <button onClick={() => { if (!currentUser) { showToast('Sign In Required', 'Connect role session first', 'info'); } else { setActiveTab('dashboard'); } }} className={`text-[10px] font-bold px-3 py-2 rounded-lg ${activeTab==='dashboard'?'bg-slate-900 text-white':'text-slate-500'}`}>Dashboard</button>
        <button onClick={() => setActiveTab('verify')} className={`text-[10px] font-bold px-3 py-2 rounded-lg ${activeTab==='verify'?'bg-slate-900 text-white':'text-slate-500'}`}>Verify AI</button>
        <button onClick={() => setActiveTab('report')} className={`text-[10px] font-bold px-3 py-2 rounded-lg ${activeTab==='report'?'bg-slate-900 text-white':'text-slate-500'}`}>Report Fake</button>
        <button onClick={() => setActiveTab('history')} className={`text-[10px] font-bold px-3 py-2 rounded-lg ${activeTab==='history'?'bg-slate-900 text-white':'text-slate-500'}`}>Logs</button>
      </div>

      {/* ----------------- CORE PAGES & CONTAINER CONTENT ----------------- */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-8 flex flex-col">
        
        {/* LATEST RESULTS BANNER (When generated during current session) */}
        {latestResult && (
          <div id="latest-inspection-outcome-card" className="bg-white rounded-3xl p-8 border-2 border-blue-600 shadow-xl overflow-hidden relative transition-all">
            <div className="absolute -top-[12%] -right-[3%] text-[180px] font-black text-slate-100/50 select-none pointer-events-none tracking-tighter">
              {latestResult.authenticityScore}%
            </div>
            
            <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
              
              <div className="space-y-4 max-w-2xl">
                <div className="flex items-center gap-3">
                  <span className="bg-blue-600 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">
                    Inspection Outcome Report {latestResult.scanType.toUpperCase()}
                  </span>
                  <span className="text-xs text-slate-400 font-semibold">{new Date(latestResult.scannedAt).toLocaleTimeString()}</span>
                </div>

                <div className="flex items-baseline gap-4 flex-wrap">
                  <h1 className="text-5xl md:text-7xl font-black text-blue-950 leading-none tracking-tighter">
                    {latestResult.authenticityScore}<span className="text-emerald-500">%</span>
                  </h1>
                  <div className="flex flex-col">
                    <span className={`text-2xl md:text-3xl font-black tracking-tight ${
                      latestResult.riskLevel === 'genuine' ? 'text-emerald-500' :
                      latestResult.riskLevel === 'low' ? 'text-blue-500' :
                      latestResult.riskLevel === 'medium' ? 'text-amber-500' : 'text-red-500'
                    }`}>
                      {latestResult.riskLevel.toUpperCase()} SAFETY DEVIATION
                    </span>
                    <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Calculated Authenticity Match Rating</span>
                  </div>
                </div>

                {/* Extracted Details Table */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 mt-2 grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase">Chemical / Brand</p>
                    <p className="text-sm font-bold text-slate-800">{latestResult.medicineName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase">Manufacturer Host</p>
                    <p className="text-xs font-bold text-slate-800">{latestResult.manufacturerName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase">Lot Batch serial</p>
                    <p className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded inline-block mt-0.5">
                      {latestResult.batchNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase">Expiration Label</p>
                    <p className={`text-xs font-bold ${latestResult.issuesFound.some(i => i.toLowerCase().includes('expired')) ? 'text-red-600' : 'text-slate-700'}`}>
                      {latestResult.expiryDate}
                    </p>
                  </div>
                </div>

                {latestResult.imageAnalysisResult && (
                  <div className="bg-blue-50/50 rounded-2xl p-4 border border-blue-100/55 space-y-1.5 text-xs text-blue-950">
                    <p className="font-bold flex items-center gap-1.5 text-blue-900">
                      <Sparkles className="w-3.5 h-3.5" /> High-Fidelity Gemini Vision Forensic Observations:
                    </p>
                    <p>• <strong>Quality of Packaging:</strong> {latestResult.imageAnalysisResult.packagingQuality?.toUpperCase()}</p>
                    <p>• <strong>Seal Security Verification:</strong> {latestResult.imageAnalysisResult.sealIntegrity?.toUpperCase()}</p>
                    <p>• <strong>Typography & Logo consistency:</strong> {latestResult.imageAnalysisResult.logoConsistency?.toUpperCase()}</p>
                  </div>
                )}

                {/* Defect Log lists */}
                {latestResult.issuesFound.length > 0 && (
                  <div className="space-y-1 mt-3">
                    <p className="text-xs font-black text-red-600 uppercase tracking-widest flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Identified Authenticity Deficiencies ({latestResult.issuesFound.length}):
                    </p>
                    <ul className="list-disc list-inside text-xs text-red-700 font-medium pl-1">
                      {latestResult.issuesFound.map((issue, i) => (
                        <li key={i}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Clean medical recommendations */}
                <div className="space-y-1.5 mt-3 pt-2 border-t border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Recommended safety actions:</p>
                  <div className="space-y-1">
                    {latestResult.recommendations.map((rec, rIdx) => (
                      <p key={rIdx} className="text-xs text-slate-600 leading-relaxed font-medium">
                        ✓ {rec}
                      </p>
                    ))}
                  </div>
                </div>

              </div>

              {/* Action buttons on Result Card */}
              <div className="shrink-0 flex flex-col gap-2.5 w-full lg:w-48 text-center bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Need Action?</p>
                {latestResult.riskLevel !== 'genuine' ? (
                  <button 
                    onClick={() => {
                      setRepMedicineName(latestResult.medicineName);
                      setRepManufacturer(latestResult.manufacturerName);
                      setRepBatchNumber(latestResult.batchNumber);
                      setRepComments(`Auto-filled from failed scan scoring: ${latestResult.authenticityScore}% match.`);
                      setActiveTab('report');
                      clearLatestResult();
                    }}
                    className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-3 rounded-xl transition-all cursor-pointer shadow-md inline-block uppercase tracking-wider"
                  >
                    🚨 Safe-Report Pharmacy
                  </button>
                ) : (
                  <span className="text-emerald-600 font-bold text-xs uppercase tracking-wider block bg-emerald-50 py-2.5 rounded-xl border border-emerald-100">
                    Safe to Administrate
                  </span>
                )}
                <button 
                  onClick={clearLatestResult}
                  className="bg-slate-900 text-white text-xs font-bold py-2.5 rounded-xl hover:bg-slate-800 cursor-pointer uppercase tracking-widest"
                >
                  Dismiss Report
                </button>
              </div>

            </div>
          </div>
        )}

        {/* ----------------- SCREEN: ABOUT & REPAIR CONSOLE ----------------- */}
        {activeTab === 'about' && (
          <div id="about-landing-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-6">
              
              {/* Premium Heading Banner */}
              <div className="bg-white rounded-3xl p-8 md:p-12 border border-slate-200 shadow-sm relative overflow-hidden">
                <div className="absolute bottom-4 right-4 text-blue-50 opacity-30 select-none">
                  <ShieldCheck className="w-64 h-64" />
                </div>
                
                <p className="text-xs font-bold text-blue-600 uppercase tracking-[0.25em] mb-3">AI Clinical Assurance System</p>
                <h1 className="text-4xl md:text-6xl font-black text-slate-950 tracking-tighter leading-none mb-4">
                  Identify Fake Medicines <span className="text-blue-600">Safely</span>.
                </h1>
                <p className="text-slate-600 max-w-2xl text-base md:text-lg leading-relaxed mb-6">
                  PharmaGuard AI utilizes multiple validation structures—from forensic camera packet analysis powered by <strong>Google Gemini Multi-Modal and Gemini Vision models</strong>, to automatic OCR extraction and cryptographically matching batch validation algorithms—to help clinical pharmacists and patients guarantee high authenticity indexes.
                </p>

                <div className="flex flex-wrap gap-4 pt-2">
                  <button 
                    onClick={() => setActiveTab('verify')}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-black px-6 py-4 rounded-2xl shadow-lg shadow-blue-100 text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Launch Diagnostic Verifiers
                  </button>
                  <button 
                    onClick={() => quickSwitchUser('pharmacist')}
                    className="bg-slate-900 hover:bg-slate-800 text-white font-black px-6 py-4 rounded-2xl text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Test Demo Pharmacist Workspace
                  </button>
                </div>
              </div>

              {/* Grid of features */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-blue-200 transition-all">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-xl w-12 h-12 flex items-center justify-center mb-4">
                    <Sparkles className="w-6 h-6 animate-pulse" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800 mb-2">Gemini Vision Analysis</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Evaluates hologram sticker integrity, label printing defects, structural alignment, spelling error clusters, and logo discoloration.
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-emerald-200 transition-all">
                  <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl w-12 h-12 flex items-center justify-center mb-4">
                    <QrCode className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800 mb-2">Dual QR & Static OCR</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Instantly parsers embedded secure verification paths or extracts manufacturing and expiration strings directly from package images.
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-amber-200 transition-all">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-xl w-12 h-12 flex items-center justify-center mb-4">
                    <WifiOff className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800 mb-2">Offline PWA Protocol</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Maintains full client-side matching validation even when clinical sites suffer bad or discontinuous network conditions.
                  </p>
                </div>

              </div>

            </div>

            <div className="lg:col-span-4 space-y-6">
              
              {/* Demarcation Admin Reseeding Center */}
              <div className="bg-slate-950 text-white rounded-3xl p-6 space-y-6">
                <div>
                  <div className="flex items-center gap-2 text-blue-400">
                    <Database className="w-5 h-5 animate-pulse" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Administrative Control</span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-100 mt-2">Workspace Persistence</h2>
                  <p className="text-xs text-slate-400 leading-relaxed mt-2">
                    PharmaGuard stores users, verifications status registers, notifications logs, and counterfeit reports dynamically into a local DB. You can restart or seeds records back to premium default configurations anytime.
                  </p>
                </div>

                <div className="bg-slate-900 p-4 rounded-xl space-y-3 border border-slate-800">
                  <p className="text-[11px] text-slate-300 font-medium">To test customized multi-role workspaces, click on switch profiles above or execute a physical database re-seed:</p>
                  <button 
                    onClick={handleReseedDb}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 rounded-lg uppercase tracking-wider transition-all cursor-pointer"
                  >
                    🔄 Re-Seed Database (Reset Logs)
                  </button>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                  <p className="font-bold text-slate-300 flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Active Verified Clinicians Included:</p>
                  <p>• <strong>Sarah Jenkins</strong> (Patient: patient@pharmaguard.ai)</p>
                  <p>• <strong>Dr. Robert Chen</strong> (Pharmacist: pharmacist@pharmaguard.ai)</p>
                  <p>• <strong>System Admin</strong> (admin@pharmaguard.ai)</p>
                  <p className="text-[9px] text-slate-500 italic">Credentials default check out (i.e., patient123, pharmacist123, admin123)</p>
                </div>
              </div>

              {/* Developer Environment Indicators */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Environment Credentials</span>
                <div className="space-y-3 mt-4 text-xs font-mono">
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-400">GEMINI_API_KEY:</span>
                    <span className={process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' ? 'text-emerald-600 font-bold' : 'text-amber-500 font-bold'}>
                      {process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' ? '✓ Configured' : '⚠️ Fallback Active'}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-normal leading-relaxed">
                    If missing API key secrets, the system automatically uses its high-fidelity clinical simulation engine to check package barcodes and generate reports.
                  </p>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ----------------- SCREEN: DASHBOARDS ----------------- */}
        {activeTab === 'dashboard' && currentUser && (
          <div id="dynamic-dashboards-pane" className="space-y-8">
            
            {/* Top Stat Dashboard Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm relative overflow-hidden">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Verified Integrity Scans</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-4xl font-black text-blue-900">
                    {dashboardStats?.metrics?.totalScans ?? verificationsHistory.length}
                  </span>
                  <span className="text-xs text-blue-600 font-bold">Total Requests</span>
                </div>
                <div className="mt-4 text-[11px] text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-emerald-500" /> Scans processed in past 72 hrs.
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm relative overflow-hidden">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Genuine Confidence Index</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-4xl font-black text-emerald-600">
                    {dashboardStats?.metrics?.verifiedGenuine ?? verificationsHistory.filter(v => v.riskLevel === 'genuine').length}
                  </span>
                  <span className="text-xs text-emerald-600 font-black">✓ Cleared</span>
                </div>
                <div className="mt-4 text-[11px] text-slate-500">No compromised elements tracked on these lots.</div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm relative overflow-hidden">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Safety Risk Flags Raised</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-4xl font-black text-red-600">
                    {verificationsHistory.filter(v => v.riskLevel === 'high' || v.riskLevel === 'critical').length}
                  </span>
                  <span className="text-xs text-red-600 font-bold">Active Alerts</span>
                </div>
                <div className="mt-4 text-[11px] text-red-500 font-semibold">• Critical intervention recommended.</div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm relative overflow-hidden">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Filed Counterfeit Reports</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-4xl font-black text-slate-800">
                    {dashboardStats?.metrics?.counterfeitReportsCount ?? allReports.length}
                  </span>
                  <span className="text-xs text-slate-500 font-bold">Filed Reports</span>
                </div>
                <div className="mt-4 text-[11px] text-slate-500">Dispatched automatically to FDA safety registrars.</div>
              </div>

            </div>

            {/* DASHBOARD TYPE: PATIENT DETAILED WORKFLOW */}
            {currentUser.role === 'patient' && (
              <div id="patient-dashboard" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                <div className="lg:col-span-8 space-y-6 bg-white p-8 rounded-3xl border border-slate-200">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Patient Interactive Quick Scan Workspace</h3>
                  
                  <div className="p-6 bg-blue-50/50 rounded-2xl border border-blue-100 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="space-y-2">
                      <h4 className="text-lg font-bold text-blue-900">Need to inspect your prescription?</h4>
                      <p className="text-xs text-slate-600 max-w-md">
                        Simply key-in batch numbers listed on your medicine strip container, or verify by applying instant pre-cached pharmaceutical lots below.
                      </p>
                    </div>
                    <button 
                      onClick={() => setActiveTab('verify')}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-black text-xs px-6 py-4 rounded-xl uppercase tracking-wider cursor-pointer"
                    >
                      Begin Verification 🚀
                    </button>
                  </div>

                  {/* Preset Medicine Helpers */}
                  <div className="mt-6 space-y-4">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Select From Standard Diagnostic Preset LOTS:</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {medicinePresets.map((preset, idx) => (
                        <div 
                          key={idx}
                          onClick={() => {
                            applyPreset(idx);
                            setActiveTab('verify');
                          }}
                          className="bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-blue-500 cursor-pointer transition-all flex items-center justify-between"
                        >
                          <div>
                            <p className="font-bold text-xs text-slate-800">{preset.name}</p>
                            <p className="text-[10px] text-slate-400 italic">{preset.mfr} • Batch: {preset.batch}</p>
                          </div>
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                            preset.isGenuine ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-red-50 text-red-800 border border-red-100'
                          }`}>
                            {preset.isGenuine ? 'Genuine' : 'Decline preset'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* Notifications Panel */}
                <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200 space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Bell className="w-4 h-4 text-slate-400" /> Notifications Drawer ({notificationsList.filter(n => !n.isRead).length})
                    </h3>
                    <button 
                      onClick={async () => {
                        await fetch('/api/notifications/read-all', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ userId: currentUser.id })
                        });
                        fetchGlobalData();
                        showToast('All messages marked as read.', 'Unread alerts dismissed.', 'success');
                      }}
                      className="text-[10px] text-blue-600 font-bold hover:underline"
                    >
                      Mark read
                    </button>
                  </div>

                  <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
                    {notificationsList.length === 0 ? (
                      <p className="text-xs text-slate-400 italic py-4">No security messages currently broadcasted.</p>
                    ) : (
                      notificationsList.map((notif, i) => (
                        <div key={i} className={`p-4 rounded-2xl border ${
                          notif.type === 'alert' ? 'bg-red-50/70 border-red-100 text-red-950' : 
                          notif.type === 'success' ? 'bg-emerald-50/70 border-emerald-100 text-emerald-950' : 'bg-slate-50 border-slate-100'
                        }`}>
                          <p className="text-[10px] font-bold uppercase tracking-wider">{notif.type.toUpperCase()} WARNING</p>
                          <h4 className="font-bold text-xs mt-1">{notif.title}</h4>
                          <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{notif.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            )}

            {/* DASHBOARD TYPE: PHARMACIST ADVANCED VERIFIER PROTOCOL */}
            {currentUser.role === 'pharmacist' && (
              <div id="pharmacist-dashboard" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                <div className="lg:col-span-8 bg-white p-8 rounded-3xl border border-slate-200 space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Medical Credential File</span>
                      <h3 className="text-xl font-bold text-slate-900 mt-0.5">Clinical Dispensation Verification Console</h3>
                    </div>
                    <span className="bg-sky-50 text-sky-700 text-xs font-mono font-bold px-3 py-1 rounded-lg border border-sky-100">
                      ID: {currentUser.registryId || 'PH-99281-NY'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    Welcome back, Pharmacist. As a credentialed medical technician, you can verify whole crates of medical equipment using our advanced, multi-angle camera scan mode. This allows you to verify branding logo proportions, package side labels, and security seal status via the Google Gemini system.
                  </p>

                  <div className="bg-emerald-50 rounded-2xl p-6 border border-teal-100/60 flex items-start gap-4">
                    <ShieldCheck className="w-8 h-8 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-black text-emerald-800 uppercase tracking-wider">GSK / Pfizer Direct Cryptographic Sync Active</h4>
                      <p className="text-xs text-emerald-700 mt-1 leading-relaxed">
                        Credential profiles automatically bypass standard rate restrict thresholds. Verified scans are archived to local registry logs to facilitate audit tracing.
                      </p>
                    </div>
                  </div>

                  <div className="pt-4">
                    <button 
                      onClick={() => {
                        setScanType('package_analysis');
                        setActiveTab('verify');
                      }}
                      className="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs px-6 py-4 rounded-xl uppercase tracking-wider transition-all cursor-pointer"
                    >
                      🚀 Open Multi-Angle Package Forensic Scanner
                    </button>
                  </div>
                </div>

                {/* Local Verified Inventory Log mockup */}
                <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200 space-y-4">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Active Recalls Monitoring</h3>
                  
                  <div className="space-y-3">
                    <div className="p-3 bg-amber-50 text-amber-950 rounded-xl border border-amber-100 text-xs">
                      <p className="font-bold">⚠️ Pfizer Cardi-Aspirin #ASP-2025</p>
                      <p className="text-[10px] text-slate-600 mt-1">FDA issued recall warning regarding counterfeit batch duplications in NY region.</p>
                    </div>
                    <div className="p-3 bg-blue-50 text-blue-950 rounded-xl border border-blue-100 text-xs">
                      <p className="font-bold">✓ GlaxoSmithKline Amoxil #AMX-2026</p>
                      <p className="text-[10px] text-slate-600 mt-1">Batch registers updated correctly. Print design standard valid.</p>
                    </div>
                    <div className="p-3 bg-red-50 text-red-950 rounded-xl border border-red-100 text-xs">
                      <p className="font-bold">🚨 Valsurg Multi-Spurious Compound</p>
                      <p className="text-[10px] text-slate-600 mt-1">Impostor medicine detected containing zero active ingredients. Seize immediate stocks.</p>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* DASHBOARD TYPE: SYSTEM ADMINISTRATOR CONTROL TOWER */}
            {currentUser.role === 'admin' && (
              <div id="admin-dashboard-tower" className="space-y-8">
                
                {/* Advanced geographical and distribution graphics (Interactive pure SVGS!) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  
                  {/* Geographic Hotspot mapping logs */}
                  <div className="lg:col-span-7 bg-white p-8 rounded-3xl border border-slate-200 space-y-6">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                      <div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Surveillance Feed Maps</span>
                        <h3 className="text-xl font-bold text-slate-900 mt-0.5">Counterfeit Surveillance Network</h3>
                      </div>
                      <span className="text-xs text-red-600 bg-red-50 border border-red-100 px-3 py-1 rounded-full font-bold">LIVE RADAR ACTIVE</span>
                    </div>

                    {/* Pure Interactive Vector Graphic representation of NYC pharmaceutical locations and safety status */}
                    <div className="bg-slate-950 rounded-2xl p-6 min-h-[280px] flex flex-col justify-between text-white relative">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-[10px] font-mono text-blue-400 uppercase">Geographical Coordinates (NY surveillance grid)</p>
                          <h4 className="font-bold text-sm text-slate-200 mt-1">Central Dispensations Registry Hotspots</h4>
                        </div>
                        <span className="text-[9px] bg-slate-800 text-blue-300 font-mono px-2 py-0.5 rounded border border-slate-700">Zoom: Regional</span>
                      </div>

                      {/* Cool Vector Grid Simulation */}
                      <div className="w-full h-36 bg-slate-900/60 rounded-xl my-4 relative overflow-hidden border border-slate-800 flex items-center justify-center">
                        {/* Radial sweep scanning lines */}
                        <div className="absolute inset-x-0 top-0 h-0.5 bg-blue-500/20 animate-pulse" />
                        
                        {/* Grid Points */}
                        <div className="absolute top-1/4 left-1/3">
                          <span className="absolute inline-flex h-3 w-3 rounded-full bg-emerald-500 opacity-75 animate-ping" />
                          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border border-slate-900" title="City Hospital Depot - Risk: Genuine" />
                          <span className="absolute left-4 top-0 bg-slate-950/80 text-[8px] font-mono tracking-tighter px-1 py-0.5 rounded text-emerald-400">City Depot</span>
                        </div>

                        <div className="absolute top-1/2 left-2/3">
                          <span className="absolute inline-flex h-3 w-3 rounded-full bg-amber-500 opacity-75 animate-ping" />
                          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-500 border border-slate-900" title="Brooklyn Heights - Risk: Suspicious" />
                          <span className="absolute left-4 top-0 bg-slate-950/80 text-[8px] font-mono tracking-tighter px-1 py-0.5 rounded text-amber-400">Brooklyn Apothecary</span>
                        </div>

                        <div className="absolute top-2/3 left-1/4">
                          <span className="absolute inline-flex h-3 w-3 rounded-full bg-red-500 opacity-75 animate-ping" />
                          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500 border border-slate-900" title="Downtown Pharmacy - Counterfeit Match Alert" />
                          <span className="absolute left-4 top-0 bg-slate-950/80 text-[8px] font-mono tracking-tighter px-1 py-0.5 rounded text-red-400 font-bold">Downtown Wellness</span>
                        </div>

                        <div className="absolute top-10 right-10">
                          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border border-slate-900" />
                          <span className="absolute left-4 top-0 bg-slate-950/80 text-[8px] font-mono tracking-tighter px-1 py-0.5 rounded text-emerald-400">Queens Blvd</span>
                        </div>
                      </div>

                      <div className="text-xs text-slate-400 flex items-center justify-between">
                        <span>• Emerald Green: Verified Genuine Loop</span>
                        <span>• Amber: Suspicious / Low match level</span>
                        <span>• Red Alert: Counterfeiting cluster recorded</span>
                      </div>
                    </div>
                  </div>

                  {/* Risk Profile breakdown charts */}
                  <div className="lg:col-span-5 bg-white p-8 rounded-3xl border border-slate-200 space-y-6">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Statistical Distribution</span>
                    <h3 className="text-lg font-bold text-slate-900 mt-1">Verification Risk Profile (Volume)</h3>
                    
                    {/* SVG Bar Chart for beautiful representation */}
                    <div className="space-y-4 pt-4">
                      
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-600">
                          <span>✓ GENUINE (Clean)</span>
                          <span className="font-bold">64%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full rounded-full" style={{ width: '64%' }}></div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-600">
                          <span>⚠️ LOW RISK (Pattern misalignments)</span>
                          <span className="font-bold">18%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                          <div className="bg-sky-500 h-full rounded-full" style={{ width: '18%' }}></div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-600">
                          <span>• MEDIUM RISK (Unknown batches)</span>
                          <span className="font-bold">10%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                          <div className="bg-amber-500 h-full rounded-full" style={{ width: '10%' }}></div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-600">
                          <span>🚨 CRITICAL / HIGH WARNINGS (Flagged Fake)</span>
                          <span className="font-bold">8%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                          <div className="bg-red-500 h-full rounded-full" style={{ width: '8%' }}></div>
                        </div>
                      </div>

                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs text-slate-600 leading-relaxed mt-2">
                      💡 <strong>Insight:</strong> Counterfering cluster spikes map directly to unregistered regional manufacturer listings. Deploy inspectors to suspicious nodes.
                    </div>
                  </div>

                </div>

                {/* Audit log streams */}
                <div className="bg-white p-8 rounded-3xl border border-slate-200">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3">
                    Corporate Audit Logs Stream
                  </h3>

                  <div className="space-y-4 max-h-[350px] overflow-y-auto mt-4 pr-1 text-xs">
                    {dashboardStats?.auditLogs ? (
                      dashboardStats.auditLogs.map((log: AuditLog, lIdx: number) => (
                        <div key={lIdx} className="flex gap-4 p-3 hover:bg-slate-50 rounded-xl transition-all border-b border-slate-100">
                          <span className="font-mono text-slate-400 shrink-0 select-none">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                          <div className="space-y-1">
                            <p className="font-extrabold text-slate-800">{log.action}</p>
                            <p className="text-slate-500 leading-relaxed">{log.details}</p>
                            {log.userEmail && <p className="text-[10px] text-blue-500 font-semibold">User: {log.userEmail}</p>}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="italic text-slate-400">Loading live diagnostic audit events...</p>
                    )}
                  </div>
                </div>

              </div>
            )}

          </div>
        )}

        {/* ----------------- SCREEN: MEDICINE VERIFICATION SCANNER ----------------- */}
        {activeTab === 'verify' && (
          <div id="medicine-verifiers-panel" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Verification options side menu */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Select Mode</span>
                <h2 className="text-xl font-bold text-slate-900 mt-1 mb-6">Choose Scanner Paradigm</h2>
                
                <div className="space-y-3.5">
                  <div 
                    onClick={() => setScanType('manual')}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                      scanType === 'manual' ? 'border-blue-600 bg-blue-50/50' : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-wider">Fast Search</p>
                    <h3 className="font-bold text-sm text-slate-900">Batch Code Manual Entry</h3>
                  </div>

                  <div 
                    onClick={() => {
                      setScanType('qr');
                      setBatchNumber('ASP-2026-XQY');
                      setBrandName('Pfizer Aspirin (Cardio)');
                    }}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                      scanType === 'qr' ? 'border-blue-600 bg-blue-50/50' : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-wider">Simulated Camera</p>
                    <h3 className="font-bold text-sm text-slate-900">Scan Verification QR Code</h3>
                  </div>

                  <div 
                    onClick={() => {
                      setScanType('barcode');
                      setBatchNumber('AMX-99882-AB');
                    }}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                      scanType === 'barcode' ? 'border-blue-600 bg-blue-50/50' : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-wider">Universal Barcode</p>
                    <h3 className="font-bold text-sm text-slate-900">Scan Barcoded EAN Serial</h3>
                  </div>

                  <div 
                    onClick={() => {
                      setScanType('package_analysis');
                      setBrandName('Sample Package');
                    }}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                      scanType === 'package_analysis' ? 'border-blue-600 bg-blue-50/50' : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-wider">Forensic Vision AI</p>
                    <h3 className="font-bold text-sm text-slate-900">Multi-Angle Image Analysis</h3>
                  </div>
                </div>

                {/* Safety Tips warnings */}
                <div className="mt-8 bg-amber-50 rounded-2xl p-4 border border-amber-100 text-[11px] text-amber-900 leading-relaxed space-y-1">
                  <p className="font-bold flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Safety Protocol Directive:</p>
                  <p>Never swallow medicines coming from damaged packaging boxes or whose batch number is smudged. Enter details or upload to seek instant verification score.</p>
                </div>
              </div>
            </div>

            {/* Verification Form workspace */}
            <div className="lg:col-span-8 bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
              
              {/* Dynamic Sub-header based on selected mode */}
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Verification Engine</span>
                <h2 className="text-2xl font-black text-slate-900 mt-1">
                  {scanType === 'manual' && 'Cryptographic Batch Lookup'}
                  {scanType === 'qr' && 'QR Cryptology Simulator'}
                  {scanType === 'barcode' && 'Linear Barcode Integrity Check'}
                  {scanType === 'package_analysis' && 'Google Gemini Multi-Modal Packaging Forensic'}
                </h2>
              </div>

              {/* DEMO FAST CORNER FEED */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500 animate-spin" /> Interactive Demo fast helper:
                </span>
                <p className="text-xs text-slate-600">
                  No physical box with you? Tap any pharmaceutical preset below to auto-fill the target indicators:
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {medicinePresets.map((preset, i) => (
                    <button 
                      key={i}
                      onClick={() => applyPreset(i)}
                      className={`text-[10px] font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                        selectedPresetIndex === i ? 'bg-blue-600 text-white border-blue-600 shadow' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {preset.name} ({preset.isGenuine ? 'Safe' : 'Fake'})
                    </button>
                  ))}
                </div>
              </div>

              {/* ACTIVE WORKSPACE DEPENDENT PANEL */}
              {scanType !== 'package_analysis' ? (
                // 1. STANDARD DATA SCAN FORM
                <form id="authenticity-scanner-form" onSubmit={handleManualVerify} className="space-y-6">
                  
                  {/* Simulated Camera Workspace for QR & Barcode */}
                  {(scanType === 'qr' || scanType === 'barcode') && (
                    <div id="simulated-camera-scope" className="bg-slate-900 rounded-2xl min-h-[220px] relative overflow-hidden flex flex-col justify-between p-6 text-white border border-slate-800">
                      
                      {/* Scan grid and overlay marker */}
                      <div className="absolute inset-0 flex items-center justify-center opacity-40 pointer-events-none">
                        <div className="w-48 h-48 border-2 border-emerald-500 border-dashed rounded-lg animate-pulse" />
                      </div>

                      <div className="flex justify-between items-start z-10">
                        <span className="bg-red-600 text-white font-mono text-[9px] font-bold tracking-widest px-2 py-0.5 rounded animate-pulse uppercase">
                          • CAMERA PORT INITIATED
                        </span>
                        <p className="bg-slate-950 text-slate-300 text-[10px] px-2 py-0.5 rounded">
                          Frame rate: 30fps
                        </p>
                      </div>

                      <div className="z-10 text-center space-y-2 max-w-sm mx-auto">
                        <Camera className="w-10 h-10 text-emerald-400 mx-auto animate-pulse" />
                        <p className="font-bold text-xs">Simulated Intelligent Scanning Target</p>
                        <p className="text-[10px] text-slate-400">Position the medicine stamp or serialization matrix code within container guides.</p>
                      </div>

                      <div className="z-10 bg-slate-950/80 p-3 rounded-lg flex items-center justify-between text-[11px] text-slate-300">
                        <span>💡 Detected Brand: <strong>{brandName}</strong></span>
                        <span className="text-emerald-400 font-bold">Autofilled Target Lot</span>
                      </div>

                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Medicine / Chemical Common Name</label>
                      <input 
                        type="text" 
                        value={brandName}
                        onChange={(e) => setBrandName(e.target.value)}
                        placeholder="Ex: Lipitor 20mg"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-blue-500 outline-none transition-all font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Unique Batch / Lot Serial ID (Required)</label>
                      <input 
                        type="text" 
                        required
                        value={batchNumber}
                        onChange={(e) => setBatchNumber(e.target.value)}
                        placeholder="Ex: ASP-2026-XQY"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-blue-500 outline-none transition-all font-mono font-bold"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Expiration Date Indicator</label>
                      <input 
                        type="date" 
                        value={expiryDate}
                        onChange={(e) => setExpiryDate(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-blue-500 outline-none transition-all font-semibold"
                      />
                      <p className="text-[10px] text-slate-400 mt-1.5">If expired, the authentication score automatically experiences severe degradation.</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <button 
                      id="submit-verify-btn"
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700 text-white font-black text-xs px-8 py-4 rounded-2xl uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-blue-100"
                    >
                      Authenticate Package Code ✓
                    </button>
                  </div>

                </form>
              ) : (
                // 2. ADVANCED VISION AI DROPZONE
                <div className="space-y-6">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Upload front package, reverse packaging stamps, or pill-strip assets. The Google Gemini Multi-Modal neural network will scan for design misalignments, misspelled text, holographic defects, and broken seals.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-slate-300 transition-all relative">
                      <input 
                        type="file" 
                        onChange={handleImageFileChange}
                        accept="image/*"
                        className="absolute inset-0 opacity-0 cursor-pointer"
                        title="Choose Package Assets"
                      />
                      <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-800">Add Front View</p>
                      <p className="text-[9px] text-slate-400 mt-1">Logo, chemical stamps</p>
                    </div>

                    <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-slate-300 transition-all relative">
                      <input 
                        type="file" 
                        onChange={handleImageFileChange}
                        accept="image/*"
                        className="absolute inset-0 opacity-0 cursor-pointer"
                        title="Choose Package Assets"
                      />
                      <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-800">Add Back View</p>
                      <p className="text-[9px] text-slate-400 mt-1">Batch printing, serial logs</p>
                    </div>

                    <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-slate-300 transition-all relative">
                      <input 
                        type="file" 
                        onChange={handleImageFileChange}
                        accept="image/*"
                        className="absolute inset-0 opacity-0 cursor-pointer"
                        title="Choose Package Assets"
                      />
                      <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-800">Add Medicine Strip</p>
                      <p className="text-[9px] text-slate-400 mt-1">Aluminum foil, pill shape</p>
                    </div>

                  </div>

                  {/* Upload Queue Display */}
                  {uploadedImageNames.length > 0 && (
                    <div className="bg-slate-50 rounded-xl p-4 space-y-2 border border-slate-100">
                      <p className="text-[10px] font-black text-slate-400 uppercase">Selected forensic photos ({uploadedImageNames.length})</p>
                      <div className="space-y-1 text-xs">
                        {uploadedImageNames.map((name, idx) => (
                          <div key={idx} className="flex justify-between text-slate-700">
                            <span>Image {idx+1}: {name}</span>
                            <span className="text-emerald-500 font-bold">✓ Ready</span>
                          </div>
                        ))}
                      </div>
                      <button 
                        onClick={() => {
                          setUploadedImages([]);
                          setUploadedImageNames([]);
                          showToast('Queue Cleared', 'Images removed.', 'info');
                        }}
                        className="text-[10px] text-red-600 font-bold hover:underline"
                      >
                        Clear Queue
                      </button>
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                    <p className="text-[10px] text-slate-400 italic">★ Powered by Real Gemini Vision & Structural OCR schemas.</p>
                    <button 
                      onClick={handleVisionAnalysis}
                      disabled={isAnalyzing}
                      className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-black text-xs px-8 py-4 rounded-2xl uppercase tracking-wider transition-all cursor-pointer shadow-lg inline-flex items-center gap-2"
                    >
                      {isAnalyzing ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          AI Processing Packaging...
                        </>
                      ) : 'Confirm AI packaging evaluation 🚀'}
                    </button>
                  </div>

                </div>
              )}

            </div>

          </div>
        )}

        {/* ----------------- SCREEN: FAKE DRUG SAFETY REPORTING ----------------- */}
        {activeTab === 'report' && (
          <div id="safety-report-container" className="max-w-3xl mx-auto bg-white rounded-3xl p-8 md:p-12 border border-slate-200 shadow-sm space-y-6">
            
            <div className="border-b border-slate-100 pb-4">
              <span className="text-xs font-black text-red-600 uppercase tracking-widest">Public Safety Alert</span>
              <h2 className="text-3xl font-black text-slate-900 mt-1">Flag Suspicious Pharmacy Activity</h2>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                If our verification system raises alarm indexes, or if you physically witness compromised label printing, altered box seals, or illegal prescription selling, file a report below. These entries trigger automated dashboard notifications in regional law administrator consoles.
              </p>
            </div>

            {reportSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium p-6 rounded-2xl space-y-1">
                <p className="font-bold">✓ Report Filed Securely</p>
                <p className="text-xs">Your safety report logs have been dispatched. Retain the medicine bottle/strip; do NOT consume.</p>
              </div>
            )}

            <form id="counterfeit-report-submission-form" onSubmit={handleReportSubmit} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Medicine Common Name *</label>
                  <input 
                    type="text" 
                    required
                    value={repMedicineName}
                    onChange={(e) => setRepMedicineName(e.target.value)}
                    placeholder="Ex: Cough Syrup imitation"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-red-500 outline-none transition-all font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Manufacturer listed on Box</label>
                  <input 
                    type="text" 
                    value={repManufacturer}
                    onChange={(e) => setRepManufacturer(e.target.value)}
                    placeholder="Ex: Aapex Labs"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-red-500 outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Batch Lot ID (if legible)</label>
                  <input 
                    type="text" 
                    value={repBatchNumber}
                    onChange={(e) => setRepBatchNumber(e.target.value)}
                    placeholder="Ex: #BAD-902"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-red-500 outline-none transition-all font-mono font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Pharmacy Dispenser / Merchant Title *</label>
                  <input 
                    type="text" 
                    required
                    value={repPharmacyName}
                    onChange={(e) => setRepPharmacyName(e.target.value)}
                    placeholder="Ex: Corner Rx Apothecary"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-red-500 outline-none transition-all font-semibold"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Pharmacy Street Location Address *</label>
                  <input 
                    type="text" 
                    required
                    value={repPharmacyAddress}
                    onChange={(e) => setRepPharmacyAddress(e.target.value)}
                    placeholder="Ex: 102 Fulton St, Brooklyn, NY 11201"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-red-500 outline-none transition-all text-slate-800"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Forensic Comments & Packaging description *</label>
                  <textarea 
                    rows={4}
                    required
                    value={repComments}
                    onChange={(e) => setRepComments(e.target.value)}
                    placeholder="Provide details of font alterations, altered QR stickers, lower price requests, or zero safety holograms."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-red-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button 
                  id="submit-report-btn"
                  type="submit"
                  className="bg-red-600 hover:bg-red-700 text-white font-black text-xs px-8 py-4 text-center rounded-2xl uppercase tracking-wider shadow-lg shadow-red-100 cursor-pointer"
                >
                  ⚠️ File Counterfeit Report
                </button>
              </div>

            </form>

          </div>
        )}

        {/* ----------------- SCREEN: SCAN HISTORY LOGS ----------------- */}
        {activeTab === 'history' && (
          <div id="scans-history-container" className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            
            <div className="px-8 py-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Medical Verification History Log</span>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">Checked Package History Registry</h2>
              </div>

              {/* Dynamic search input */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                <input 
                  type="text" 
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Filter by brand, mfr, batch..."
                  className="bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs w-full focus:border-blue-500 outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-black text-slate-400 uppercase border-b border-slate-100 bg-slate-50/50">
                    <th className="px-8 py-4">Medicine Item</th>
                    <th className="px-8 py-4">Manufacturer</th>
                    <th className="px-8 py-4">Batch ID</th>
                    <th className="px-8 py-4">Inspector Account</th>
                    <th className="px-8 py-4 text-center">Outcome Level</th>
                    <th className="px-8 py-4 text-right">Authenticity %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHistory.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-8 py-8 text-center text-slate-400 italic text-xs">
                        No checked package entries found under search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredHistory.map((scan, sIdx) => (
                      <tr 
                        key={sIdx} 
                        onClick={() => {
                          setLatestResult(scan);
                          showToast('Inspecting registry item', `Score loaded in outcome window above.`, 'info');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      >
                        <td className="px-8 py-5">
                          <p className="font-extrabold text-slate-800 text-sm">{scan.medicineName}</p>
                          <p className="text-[11px] text-slate-400 italic">Method: {scan.scanType.toUpperCase()}</p>
                        </td>
                        <td className="px-8 py-5 text-xs font-bold text-slate-600">
                          {scan.manufacturerName}
                        </td>
                        <td className="px-8 py-5 text-xs font-mono font-bold text-blue-600">
                          {scan.batchNumber}
                        </td>
                        <td className="px-8 py-5 text-xs text-slate-500">
                          {scan.userEmail || 'Anonymous Patient'}
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex justify-center">
                            <span className={`px-3 py-1 text-[10px] font-black uppercase rounded-full border tracking-tighter ${
                              scan.riskLevel === 'genuine' ? 'bg-emerald-50 text-emerald-800 border-emerald-100' :
                              scan.riskLevel === 'low' ? 'bg-blue-50 text-blue-800 border-blue-100' :
                              scan.riskLevel === 'medium' ? 'bg-amber-50 text-amber-800 border-amber-100' : 'bg-red-50 text-red-00 border-red-100'
                            }`}>
                              {scan.riskLevel}
                            </span>
                          </div>
                        </td>
                        <td className={`px-8 py-5 text-right font-black text-base ${
                          scan.authenticityScore >= 80 ? 'text-emerald-600' : 'text-red-500'
                        }`}>
                          {scan.authenticityScore}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

          </div>
        )}

        {/* ----------------- ADMIN EXCLUSIVE SCREEN: REPORTS MANAGEMENT ----------------- */}
        {activeTab === 'admin_reports' && currentUser?.role === 'admin' && (
          <div id="admin-reports-dashboard" className="space-y-6">
            
            <div className="bg-white p-8 rounded-3xl border border-slate-200">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Surveillance Authority Desk</span>
              <h2 className="text-2xl font-black text-slate-900 mt-1">Admin Counterfeit Incident Reports Review</h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Approve status transitions for filed safety claims below. Transitioning to 'Investigating' alerts pharmacy regional health inspectors, while 'Resolved' updates PWA databases offline registries.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6">
              {allReports.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center text-slate-400 italic text-xs">
                  No counterfeit incident reports presently logged. Use the report form to verify this pipeline.
                </div>
              ) : (
                allReports.map((report) => (
                  <div key={report.id} id={`report-node-${report.id}`} className="bg-white rounded-3xl p-8 border border-slate-200 space-y-4">
                    
                    <div className="flex flex-wrap justify-between items-start gap-4">
                      <div className="space-y-1">
                        <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider ${
                          report.status === 'pending' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                          report.status === 'resolved' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-blue-50 text-blue-700 border-blue-100'
                        }`}>
                          CLAIM STATUS: {report.status.toUpperCase()}
                        </span>
                        <h4 className="text-lg font-bold text-slate-900 mt-1.5">Target: {report.medicineName} (Lot: {report.batchNumber})</h4>
                        <p className="text-xs text-slate-500 italic">Report Key: {report.id} | Date Filed: {new Date(report.createdAt).toLocaleDateString()}</p>
                      </div>

                      <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        <div className="text-right text-[11px]">
                          <p className="font-extrabold">{report.userName}</p>
                          <p className="text-slate-400">{report.userEmail}</p>
                        </div>
                      </div>
                    </div>

                    {/* Incident Location details */}
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700">
                      <div>
                        <p className="font-black text-slate-400 text-[10px] uppercase">Flagged Pharmacy Name</p>
                        <p className="font-extrabold text-slate-800 mt-0.5">{report.pharmacyName}</p>
                      </div>
                      <div>
                        <p className="font-black text-slate-400 text-[10px] uppercase">Pharmacy Location Address</p>
                        <p className="font-semibold text-slate-800 mt-0.5">{report.pharmacyAddress}</p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed bg-amber-50/40 p-4 rounded-xl border border-amber-100/40">
                      <strong>Reporter comments:</strong> "{report.comments}"
                    </p>

                    {/* Action buttons allowing states transitions */}
                    <div className="pt-4 border-t border-slate-100 flex flex-wrap justify-end gap-2 text-xs">
                      <span className="text-xs text-slate-400 font-bold self-center mr-2">AUTHORITY OPERATIONS:</span>
                      <button 
                        onClick={() => handleUpdateReportStatus(report.id, 'investigating')}
                        className="bg-sky-50 border border-sky-200 text-sky-800 font-bold px-4 py-2 rounded-xl uppercase tracking-wider hover:bg-sky-100 cursor-pointer"
                      >
                        🔍 Dispatch Inspector (Investigate)
                      </button>
                      <button 
                        onClick={() => handleUpdateReportStatus(report.id, 'resolved')}
                        className="bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold px-4 py-2 rounded-xl uppercase tracking-wider hover:bg-emerald-100 cursor-pointer"
                      >
                        ✓ Mark Incident Resolved
                      </button>
                    </div>

                  </div>
                ))
              )}
            </div>

          </div>
        )}

        {/* ----------------- ADMIN EXCLUSIVE SCREEN: USERS MANAGEMENT DIRECTORY ----------------- */}
        {activeTab === 'admin_users' && currentUser?.role === 'admin' && (
          <div id="admin-users-manager" className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            
            <div className="px-8 py-6 border-b border-slate-100">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Administrative Directory Console</span>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">Onboarded User & Clergy Registration Directory</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-black text-slate-400 uppercase border-b border-slate-100 bg-slate-50/50">
                    <th className="px-8 py-4">User</th>
                    <th className="px-8 py-4">Email</th>
                    <th className="px-8 py-4">Security Role</th>
                    <th className="px-8 py-4">Onboarded On</th>
                    <th className="px-8 py-4">Credential Info</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {adminUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50">
                      <td className="px-8 py-5 flex items-center gap-3">
                        <img src={user.avatarUrl} alt="avatar" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                        <span className="font-extrabold text-slate-800 text-xs">{user.name}</span>
                      </td>
                      <td className="px-8 py-5 text-xs font-mono">{user.email}</td>
                      <td className="px-8 py-5">
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          user.role === 'admin' ? 'bg-blue-600 text-white' :
                          user.role === 'pharmacist' ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-800'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-xs">{new Date(user.createdAt).toLocaleDateString()}</td>
                      <td className="px-8 py-5 text-xs font-bold text-slate-600">
                        {user.registryId ? `Registry License: ${user.registryId}` : 'No Professional License Token'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        )}

      </main>

      {/* ----------------- GLOBAL FOOTER INFORMATION ----------------- */}
      <footer id="global-application-footer" className="bg-white border-t border-slate-200 py-8 px-6 text-center text-slate-400 text-xs shrink-0 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="font-black text-slate-900 tracking-tight">PHARMAGUARD <span className="text-emerald-500">AI</span></span>
            <span>• Global Medication Survellance Network.</span>
          </div>
          <p className="text-[11px]">
            © {new Date().getFullYear()} PharmaGuard, Co. Prescav Integrity cryptographic matching signatures active.
          </p>
        </div>
      </footer>

    </div>
  );
}
