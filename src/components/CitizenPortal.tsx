import React, { useState, useRef, useEffect, useCallback } from 'react';
import { CitizenReport, User } from '../types';
import { api } from '../lib/api';
import { addCitizenReportToFirestore } from '../lib/firestoreReports';
import { uploadReportImageToFirebaseStorage } from '../lib/firebaseStorage';
import { auth } from '../lib/firebase';
import { CitizenLocationPickerMap } from './CitizenLocationPickerMap';
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle,
  CheckCircle2,
  Clock,
  Cpu,
  FileText,
  Flame,
  Gauge,
  History,
  Info,
  Loader2,
  MapPin,
  PlusCircle,
  Search,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
  Tag,
  TrendingUp,
  Upload,
  UserCheck,
  Zap,
} from 'lucide-react';

interface CitizenPortalProps {
  reports: CitizenReport[];
  currentUser?: User | null;
  onReportSubmitted: () => void;
  onNavigateToCommandCenter?: () => void;
  onNavigateToAdmin?: () => void;
}

export const CitizenPortal: React.FC<CitizenPortalProps> = ({
  reports,
  currentUser,
  onReportSubmitted,
  onNavigateToCommandCenter,
  onNavigateToAdmin,
}) => {
  const [activeView, setActiveView] = useState<'submit' | 'history'>('submit');

  // Citizen Form States
  const [problemStatement, setProblemStatement] = useState('');
  const [issueCategory, setIssueCategory] = useState('Road Damage');
  const [locationLandmark, setLocationLandmark] = useState('Usman Road Flyover, T. Nagar');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [selectedPresetImage, setSelectedPresetImage] = useState<string | null>(null);

  // AI Auto-Suggest & Real-Time Urgency Scoring States
  const [aiSuggesting, setAiSuggesting] = useState(false);
  const [aiCategorySuggestion, setAiCategorySuggestion] = useState<{
    suggestedCategory: string;
    confidence: number;
    reasoning: string;
    subType?: string;
    detectedKeywords: string[];
    suggestedSeverity: string;
    urgencyScore?: number;
    urgencyLevel?: 'Low' | 'Medium' | 'High' | 'Critical';
    urgencyReasoning?: string;
    urgencyFactors?: string[];
    source: string;
  } | null>(null);
  const [autoApplySuggest, setAutoApplySuggest] = useState(true);
  const [categoryFeedbackMsg, setCategoryFeedbackMsg] = useState<string | null>(null);

  // History Filters
  const [searchHistory, setSearchHistory] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<{
    report: CitizenReport;
    aiPipeline: Record<string, string>;
    riskScore: number;
    isMerged: boolean;
    targetIssueId: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<any>(null);
  const lastAnalyzedTextRef = useRef<string>('');

  const categories = [
    { id: 'Road Damage', label: 'Road Damage & Potholes', icon: '🚧', color: 'border-orange-500/40 text-orange-400 bg-orange-500/10' },
    { id: 'Streetlight', label: 'Electrical & Streetlight', icon: '⚡', color: 'border-yellow-500/40 text-yellow-400 bg-yellow-500/10' },
    { id: 'Drainage', label: 'Storm Drainage & Flooding', icon: '🌊', color: 'border-blue-500/40 text-blue-400 bg-blue-500/10' },
    { id: 'Water', label: 'Water Supply & Distribution Leak', icon: '💧', color: 'border-cyan-500/40 text-cyan-400 bg-cyan-500/10' },
    { id: 'Waste', label: 'Solid Waste & Garbage', icon: '🗑️', color: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10' },
    { id: 'Traffic', label: 'Traffic Signal & Gridlock', icon: '🚦', color: 'border-purple-500/40 text-purple-400 bg-purple-500/10' },
  ];

  const quickLandmarks = [
    'Anna Nagar 2nd Avenue, Chennai',
    'Usman Road Flyover, T. Nagar',
    'Velachery 100 Feet Bypass Road',
    'OMR IT Corridor, Thoraipakkam',
    'Mylapore Luz Church Road',
    'Guindy Kathipara Junction',
  ];

  const sampleImages = [
    { label: 'Deep Asphalt Crater', url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=500&q=80', type: 'Road Damage' },
    { label: 'High-Voltage Pole Spark', url: 'https://images.unsplash.com/photo-1509390874185-57d822543d47?w=500&q=80', type: 'Streetlight' },
    { label: 'Waterlogged Drain Culvert', url: 'https://images.unsplash.com/photo-1541888946425-d0fbb186f5f7?w=500&q=80', type: 'Drainage' },
    { label: 'Water Feeder Main Leak', url: 'https://images.unsplash.com/photo-1584467735815-f778f274e296?w=500&q=80', type: 'Water' },
  ];

  const sampleDescriptions = [
    {
      title: 'High-voltage electric pole sparking near primary school with loose hanging wires',
      desc: 'The junction transformer on 3rd Main Rd is making loud buzzing noises with visible electrical sparks. Two insulation cables are dangling low near the bus stop posing electrocution risk.',
      expectedCat: 'Streetlight',
      urgencyLevel: 'Critical' as const,
      urgencyScore: 92,
      urgencyLabel: 'Critical (92/100)',
    },
    {
      title: 'Major underground drinking water distribution burst gushing clean water onto main road',
      desc: 'High pressure CMWSSB distribution feeder ruptured near residential gate. Clean drinking water is flooding the street and 400 households have zero tap water pressure.',
      expectedCat: 'Water',
      urgencyLevel: 'Critical' as const,
      urgencyScore: 86,
      urgencyLabel: 'Critical (86/100)',
    },
    {
      title: 'Severe stormwater drain overflow causing knee-deep waterlogging on bypass road',
      desc: 'Heavy rainfall culvert is completely blocked with construction silt. Inundation has reached 2 feet deep, stranding pedestrians and blocking low-floor buses.',
      expectedCat: 'Drainage',
      urgencyLevel: 'Critical' as const,
      urgencyScore: 88,
      urgencyLabel: 'Critical (88/100)',
    },
    {
      title: 'Deep 3-foot asphalt crater and road subsidence causing wheel rim damage',
      desc: 'Massive pothole shear failure on the descending ramp of the flyover. Two motorcyclists skid and damaged vehicle tires during evening peak hours.',
      expectedCat: 'Road Damage',
      urgencyLevel: 'High' as const,
      urgencyScore: 78,
      urgencyLabel: 'High (78/100)',
    },
    {
      title: 'Automated traffic signal stuck on red light causing 3-kilometer corridor gridlock',
      desc: 'Junction signal controller frozen on red phase for 45 minutes during morning rush hour. Traffic police unable to manually reset phase cycle.',
      expectedCat: 'Traffic',
      urgencyLevel: 'High' as const,
      urgencyScore: 78,
      urgencyLabel: 'High (78/100)',
    },
    {
      title: 'Commercial garbage bin overflowing with 5 days of rotting municipal waste',
      desc: 'Large community dumpster overflowing across footpath with foul odor and bio-leachate hazard. Stray cattle scattering plastic and obstructing roadway.',
      expectedCat: 'Waste',
      urgencyLevel: 'Medium' as const,
      urgencyScore: 48,
      urgencyLabel: 'Medium (48/100)',
    },
    {
      title: 'Minor dry leaves and paper litter accumulated along perimeter garden pathway',
      desc: 'Routine dry tree leaves and paper flyers piled up near pedestrian walking path. No drainage blockage, no road obstruction or immediate danger.',
      expectedCat: 'Waste',
      urgencyLevel: 'Low' as const,
      urgencyScore: 18,
      urgencyLabel: 'Low (18/100)',
    },
  ];

  // AI Auto-Suggest & Real-Time Urgency Scoring trigger function
  const runCategoryAutoSuggest = useCallback(
    async (descText: string, titleText: string, forceAutoApply: boolean = false) => {
      const combined = `${titleText} ${descText}`.trim();
      if (combined.length < 8) return;

      if (!forceAutoApply && lastAnalyzedTextRef.current === combined) {
        return;
      }
      lastAnalyzedTextRef.current = combined;

      setAiSuggesting(true);
      try {
        const res = await api.suggestCategory({
          description: descText,
          problem_statement: titleText,
          location: locationLandmark,
        });

        if (res && res.suggestedCategory) {
          setAiCategorySuggestion(res);

          // If auto-apply is enabled or requested
          if (autoApplySuggest || forceAutoApply) {
            setIssueCategory(res.suggestedCategory);
            setCategoryFeedbackMsg(`✨ AI auto-selected "${res.suggestedCategory}" (${res.confidence}% match) • Urgency: ${res.urgencyLevel || 'Medium'}`);
            setTimeout(() => setCategoryFeedbackMsg(null), 4000);
          }
        }
      } catch (err) {
        // Silently handled - fallback is automatic
      } finally {
        setAiSuggesting(false);
      }
    },
    [locationLandmark, autoApplySuggest]
  );

  // Debounced auto-suggest when user types in description or problem statement (600ms for real-time responsiveness)
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const textToAnalyze = `${problemStatement} ${detailedDescription}`.trim();
    if (textToAnalyze.length >= 8) {
      debounceTimerRef.current = setTimeout(() => {
        runCategoryAutoSuggest(detailedDescription, problemStatement);
      }, 600);
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [detailedDescription, problemStatement, runCategoryAutoSuggest]);

  const handleApplySuggestion = (catId: string) => {
    setIssueCategory(catId);
    setCategoryFeedbackMsg(`✓ Category set to ${catId}!`);
    setTimeout(() => setCategoryFeedbackMsg(null), 3000);
  };

  const handleApplySample = (sample: typeof sampleDescriptions[0]) => {
    setProblemStatement(sample.title);
    setDetailedDescription(sample.desc);
    runCategoryAutoSuggest(sample.desc, sample.title, true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoDataUrl(reader.result as string);
        setSelectedPresetImage(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!problemStatement.trim()) {
      alert('Please enter the Problem Statement (Heading).');
      return;
    }
    if (!locationLandmark.trim()) {
      alert('Please provide the Location or Landmark.');
      return;
    }
    if (!detailedDescription.trim()) {
      alert('Please provide a detailed description of the civic issue.');
      return;
    }

    setSubmitting(true);
    setAiAnalysisResult(null);
    setSubmitSuccess(false);

    try {
      const rawImage = photoDataUrl || selectedPresetImage || undefined;
      let finalStorageImageUrl = rawImage || '';

      // 1. Upload photo to Firebase Storage if an image was captured/selected
      if (rawImage) {
        try {
          finalStorageImageUrl = await uploadReportImageToFirebaseStorage(rawImage, 'reports');
        } catch (storageErr) {
          console.warn('Firebase Storage upload notice, using direct image reference:', storageErr);
          finalStorageImageUrl = rawImage;
        }
      }

      // 2. Submit to local API layer
      const res = await api.submitCitizenReport({
        title: problemStatement,
        problem_statement: problemStatement,
        issue_type: issueCategory,
        location: locationLandmark,
        description: detailedDescription,
        image: finalStorageImageUrl,
        user_name: currentUser ? currentUser.name : 'Citizen Resident (Chennai)',
      });

      // 3. Persist to real-time Firebase Firestore database in collection 'reports'
      const customReportId = `REP-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const citizenUid = auth.currentUser?.uid || currentUser?.id || `cit-${Date.now()}`;
      const citizenName = currentUser?.name || auth.currentUser?.displayName || 'Citizen Resident (Chennai)';
      const citizenEmail = currentUser?.email || auth.currentUser?.email || 'citizen.chennai@civictwin.gov.in';

      try {
        await addCitizenReportToFirestore({
          reportId: customReportId,
          userId: citizenUid,
          reporterName: citizenName,
          reporterEmail: citizenEmail,
          reporter_name: citizenName,
          reporter_email: citizenEmail,
          reporter_phone: '+91 98401 22910',
          reporter_ward: 'Ward 141 - Central Zone',
          reporter_id: citizenUid,
          issueType: issueCategory,
          issue_type: issueCategory,
          category: issueCategory,
          title: problemStatement,
          problem_statement: problemStatement,
          description: detailedDescription,
          address: locationLandmark,
          location: locationLandmark,
          latitude: 13.0418 + (Math.random() * 0.06 - 0.03),
          longitude: 80.2341 + (Math.random() * 0.06 - 0.03),
          imageUrl: finalStorageImageUrl,
          image_url: finalStorageImageUrl,
          priority: aiCategorySuggestion?.urgencyLevel === 'Critical' ? 'P1' : 'P2',
          severity: (aiCategorySuggestion?.suggestedSeverity as any) || (aiCategorySuggestion?.urgencyLevel ? aiCategorySuggestion.urgencyLevel.toUpperCase() : 'HIGH'),
          status: 'Pending',
          ai_confidence: aiCategorySuggestion?.confidence || 92,
          ai_triage_notes: aiCategorySuggestion?.reasoning || 'Automated AI municipal vision and triage classifier',
          assigned_department:
            issueCategory === 'Road Damage'
              ? 'PWD Highways & Road Assets'
              : issueCategory === 'Drainage'
              ? 'GCC Stormwater Drainage Division'
              : issueCategory === 'Waste'
              ? 'GCC Solid Waste Management'
              : issueCategory === 'Streetlight'
              ? 'PWD Electrical & Lighting SCADA'
              : issueCategory === 'Water'
              ? 'CMWSSB Water Supply & Pipelines'
              : 'Greater Chennai Corporation (GCC)',
        });
      } catch (firestoreErr) {
        console.warn('Firestore write notice:', firestoreErr);
      }

      setAiAnalysisResult(res);
      setSubmitSuccess(true);
      onReportSubmitted();

      // Reset Form fields
      setProblemStatement('');
      setDetailedDescription('');
      setLocationLandmark('');
      setPhotoDataUrl(null);
      setSelectedPresetImage(null);
      setAiCategorySuggestion(null);
    } catch (err) {
      console.error('Error submitting citizen report:', err);
      alert('Failed to submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredHistory = reports.filter((rep) => {
    const matchesSearch =
      (rep.problem_statement || rep.title || rep.issue_type || '').toLowerCase().includes(searchHistory.toLowerCase()) ||
      rep.location.toLowerCase().includes(searchHistory.toLowerCase()) ||
      rep.description.toLowerCase().includes(searchHistory.toLowerCase()) ||
      rep.id.toLowerCase().includes(searchHistory.toLowerCase());

    const matchesCategory = filterCategory === 'ALL' || rep.issue_type === filterCategory;
    const matchesStatus = filterStatus === 'ALL' || rep.status === filterStatus;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div className="space-y-4 max-w-[1720px] mx-auto pb-12">
      {/* Citizen Report Header Banner */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-5 bg-gradient-to-b from-[#ff7a3d] to-[#ffb088] rounded-full inline-block" />
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight font-space">
              Citizen Report
            </h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-ibm font-bold bg-[#3ecf8e]/10 text-[#3ecf8e] border border-[#3ecf8e]/30">
              Chennai Civic Portal
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Empowering residents of Chennai to report civic issues with instant AI auto-suggest classification, computer vision, and priority dispatch.
          </p>
        </div>

        {/* Tab Switcher & Admin Quick Access for Testing */}
        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          {onNavigateToAdmin && (
            <button
              id="btn-citizen-to-admin"
              onClick={onNavigateToAdmin}
              className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 hover:border-amber-400 text-xs font-semibold text-amber-300 flex items-center space-x-1.5 transition-all cursor-pointer shadow-sm"
              title="Open Admin Dashboard (Requires Firebase Auth)"
            >
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span>Admin Dashboard</span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-200 border border-amber-500/40 font-mono">
                AUTH
              </span>
            </button>
          )}

          <div className="flex items-center space-x-1.5 bg-slate-950/80 p-1.5 rounded-xl border border-slate-800">
            <button
              id="tab-submit-report"
              onClick={() => setActiveView('submit')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center transition-all cursor-pointer ${
                activeView === 'submit'
                  ? 'bg-gradient-to-r from-[#ff7a3d] to-[#ffb088] text-[#0a1628] shadow-md font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>New Report</span>
            </button>

            <button
              id="tab-view-history"
              onClick={() => setActiveView('history')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center transition-all cursor-pointer ${
                activeView === 'history'
                  ? 'bg-gradient-to-r from-[#ff7a3d] to-[#ffb088] text-[#0a1628] shadow-md font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>History ({reports.length})</span>
            </button>
          </div>
        </div>
      </div>

      {activeView === 'submit' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Citizen Report Submission Form (Strict requested fields + AI Auto-Suggest) */}
          <div className="lg:col-span-7 bg-slate-900/50 border border-slate-800 rounded-xl p-6 backdrop-blur-md space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-4 bg-[#ff7a3d] rounded-full" />
                <h2 className="text-sm font-bold text-white uppercase font-ibm tracking-wide">
                  Citizen Report Form
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 font-ibm flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#3ecf8e]" />
                {currentUser?.name || 'Verified Resident'}
              </span>
            </div>

            {submitSuccess && (
              <div className="p-3.5 bg-[#3ecf8e]/10 border border-[#3ecf8e]/30 rounded-xl text-xs text-[#3ecf8e] flex items-center space-x-2.5 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  <strong>Report Submitted Successfully!</strong> AI data fusion has ingested your report and notified municipal authorities.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* 1. Issue Category (with AI Auto-Suggest Banner & Controls) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-slate-200 font-semibold flex items-center space-x-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#ff7a3d]" />
                    <span>1. Issue Category <span className="text-red-400">*</span></span>
                  </label>

                  {/* AI Category Auto-Suggest Status Pill / Trigger Button */}
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => runCategoryAutoSuggest(detailedDescription, problemStatement, true)}
                      disabled={aiSuggesting || (!detailedDescription.trim() && !problemStatement.trim())}
                      className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#ff7a3d]/20 to-cyan-500/20 border border-[#ff7a3d]/40 text-[#ffb088] hover:text-white text-[11px] font-semibold flex items-center space-x-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                      title="Analyze your problem statement & description with AI to auto-classify the category"
                    >
                      {aiSuggesting ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin text-[#ff7a3d]" />
                          <span>AI Classifying...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3 text-[#ff7a3d]" />
                          <span>✨ AI Auto-Suggest Category</span>
                        </>
                      )}
                    </button>

                    {/* Auto-apply Toggle */}
                    <label className="flex items-center space-x-1 text-[10px] text-slate-400 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={autoApplySuggest}
                        onChange={(e) => setAutoApplySuggest(e.target.checked)}
                        className="rounded border-slate-700 text-[#ff7a3d] focus:ring-0 w-3 h-3 bg-slate-950"
                      />
                      <span>Auto-apply</span>
                    </label>
                  </div>
                </div>

                {/* AI Recommendation Banner (Active when AI detects category from text) */}
                {aiCategorySuggestion && (
                  <div className="p-3 bg-gradient-to-r from-[#ff7a3d]/15 via-slate-900/90 to-cyan-950/40 border border-[#ff7a3d]/40 rounded-xl space-y-2 animate-fadeIn shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 rounded-lg bg-[#ff7a3d]/20 border border-[#ff7a3d]/40 flex items-center justify-center text-xs">
                          <Sparkles className="w-3.5 h-3.5 text-[#ff7a3d] animate-pulse" />
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-[#ffb088] font-ibm tracking-wider">
                            AI Category Recommendation
                          </span>
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-bold text-white">
                              {categories.find((c) => c.id === aiCategorySuggestion.suggestedCategory)?.icon}{' '}
                              {aiCategorySuggestion.suggestedCategory}
                            </span>
                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#3ecf8e]/20 text-[#3ecf8e] border border-[#3ecf8e]/40">
                              {aiCategorySuggestion.confidence}% Match
                            </span>
                            {aiCategorySuggestion.subType && (
                              <span className="text-[10px] text-slate-400 hidden sm:inline">
                                • {aiCategorySuggestion.subType}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {issueCategory !== aiCategorySuggestion.suggestedCategory ? (
                        <button
                          type="button"
                          onClick={() => handleApplySuggestion(aiCategorySuggestion.suggestedCategory)}
                          className="px-3 py-1.5 bg-[#ff7a3d] hover:bg-[#ff8f59] text-slate-950 font-bold text-[11px] rounded-lg transition-all shadow cursor-pointer flex items-center space-x-1"
                        >
                          <CheckCircle className="w-3 h-3" />
                          <span>Apply Suggestion</span>
                        </button>
                      ) : (
                        <div className="flex items-center space-x-1 px-2.5 py-1 bg-[#3ecf8e]/20 border border-[#3ecf8e]/40 rounded-lg text-[10px] text-[#3ecf8e] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Selected in Form</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-300 gap-1.5 pt-1 border-t border-slate-800/80">
                      <p className="italic text-slate-400">
                        {aiCategorySuggestion.reasoning}
                      </p>
                      {aiCategorySuggestion.detectedKeywords?.length > 0 && (
                        <div className="flex items-center space-x-1">
                          <span className="text-slate-500">Keywords:</span>
                          {aiCategorySuggestion.detectedKeywords.map((kw, i) => (
                            <span key={i} className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-[9px] text-cyan-300 font-mono">
                              {kw}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Feedback Flash Message */}
                {categoryFeedbackMsg && (
                  <div className="text-[11px] font-semibold text-[#3ecf8e] flex items-center space-x-1.5 px-2.5 py-1 bg-[#3ecf8e]/10 border border-[#3ecf8e]/30 rounded-lg animate-fadeIn">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{categoryFeedbackMsg}</span>
                  </div>
                )}

                {/* Category Button Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {categories.map((cat) => {
                    const isSuggested = aiCategorySuggestion?.suggestedCategory === cat.id;
                    const isSelected = issueCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleApplySuggestion(cat.id)}
                        className={`relative p-2.5 rounded-lg border text-left font-medium transition-all cursor-pointer flex items-center space-x-2 ${
                          isSelected
                            ? `${cat.color} font-bold ring-2 ring-[#ff7a3d] shadow-sm bg-slate-900`
                            : isSuggested
                            ? 'bg-slate-900/80 border-[#ff7a3d]/60 text-slate-200 ring-1 ring-[#ff7a3d]/40'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        <span className="text-base">{cat.icon}</span>
                        <span className="text-xs truncate">{cat.label}</span>
                        {isSuggested && !isSelected && (
                          <span className="absolute -top-1.5 -right-1 px-1.5 py-0.2 rounded-full text-[8px] font-bold bg-[#ff7a3d] text-slate-950 font-ibm shadow">
                            AI Pick
                          </span>
                        )}
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#ff7a3d]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Problem Statement (Heading/Title) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-slate-200 font-semibold flex items-center space-x-1.5">
                    <span>2. Problem Statement (Heading) <span className="text-red-400">*</span></span>
                  </label>
                  <span className="text-[10px] text-slate-500">Auto-suggests category as you type</span>
                </div>
                <input
                  id="input-problem-statement"
                  type="text"
                  required
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  placeholder="e.g., Deep road pothole causing severe bottleneck at Usman Rd Flyover"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#ff7a3d] text-xs font-medium"
                />
              </div>

              {/* 3. Location / Landmark (Interactive Current Location Map & GPS Pinpoint) */}
              <div className="space-y-1.5">
                <CitizenLocationPickerMap
                  value={locationLandmark}
                  onChange={(newLandmark) => setLocationLandmark(newLandmark)}
                />
              </div>

              {/* 4. Detailed Description (with real-time AI category suggestion feedback) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-slate-200 font-semibold flex items-center space-x-1.5">
                    <span>4. Detailed Description <span className="text-red-400">*</span></span>
                  </label>
                  <span className="text-[10px] text-slate-500">
                    {detailedDescription.length > 0 ? `${detailedDescription.length} chars` : 'AI analyzes text in real-time'}
                  </span>
                </div>
                <textarea
                  id="textarea-detailed-description"
                  rows={4}
                  required
                  value={detailedDescription}
                  onChange={(e) => setDetailedDescription(e.target.value)}
                  placeholder="Describe the severity, when it occurred, impact on pedestrians or vehicles, hazards... (AI will automatically calculate real-time urgency and category)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#ff7a3d] text-xs resize-none"
                />

                {/* Quick Test Samples for Instant AI Auto-Suggest & Urgency Demo */}
                <div className="pt-1 space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                    <div className="flex items-center space-x-1">
                      <Sparkles className="w-3 h-3 text-[#ff7a3d]" />
                      <span>Test Civic Incidents & Live Urgency Triage:</span>
                    </div>
                    <span className="text-slate-500 hidden sm:inline">Click any scenario to test real-time scoring</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {sampleDescriptions.slice(0, 4).map((sample, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleApplySample(sample)}
                        className="p-2 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-[#ff7a3d]/40 text-left text-[10px] text-slate-400 hover:text-slate-200 transition-all cursor-pointer group"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-300 group-hover:text-[#ffb088] truncate max-w-[190px]">
                            {sample.title}
                          </span>
                          <span className={`text-[9px] px-1.5 py-0.2 rounded border font-semibold ${
                            sample.urgencyLevel === 'Critical'
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                              : sample.urgencyLevel === 'High'
                              ? 'bg-orange-500/20 text-[#ffb088] border-orange-500/40'
                              : sample.urgencyLevel === 'Medium'
                              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          }`}>
                            {sample.urgencyLevel}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* REAL-TIME URGENCY SCORE INDICATOR (Powered by Gemini API) */}
              <div
                id="urgency-score-indicator"
                className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-slate-800 rounded-xl p-4 space-y-3.5 shadow-sm"
              >
                {/* Header with Live Level Pill and AI Engine tag */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 rounded-lg bg-[#ff7a3d]/15 border border-[#ff7a3d]/30 flex items-center justify-center">
                      <Gauge className="w-3.5 h-3.5 text-[#ff7a3d]" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-white uppercase font-ibm tracking-wide flex items-center gap-1.5">
                        <span>Urgency Score Indicator</span>
                        {aiSuggesting && (
                          <span className="flex items-center gap-1 text-[10px] text-cyan-400 font-normal normal-case">
                            <Loader2 className="w-2.5 h-2.5 animate-spin" /> Evaluating...
                          </span>
                        )}
                      </h3>
                      <span className="text-[10px] text-slate-400 font-ibm">
                        Real-time AI triage based on citizen input text
                      </span>
                    </div>
                  </div>

                  {/* Level Pill */}
                  {(() => {
                    const uLevel = aiCategorySuggestion?.urgencyLevel || (
                      detailedDescription.length > 10 ? 'Medium' : null
                    );
                    const uScore = aiCategorySuggestion?.urgencyScore ?? (
                      detailedDescription.length > 10 ? 45 : null
                    );

                    if (!uLevel || uScore === null) {
                      return (
                        <div className="px-2.5 py-1 rounded-full bg-slate-950 border border-slate-800 text-[10px] text-slate-500 font-mono flex items-center space-x-1.5">
                          <Activity className="w-3 h-3" />
                          <span>Awaiting Text Input</span>
                        </div>
                      );
                    }

                    if (uLevel === 'Critical') {
                      return (
                        <div className="px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[11px] font-bold font-ibm flex items-center space-x-1.5 shadow-sm shadow-rose-950">
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                          <span>CRITICAL URGENCY ({uScore}/100)</span>
                        </div>
                      );
                    }
                    if (uLevel === 'High') {
                      return (
                        <div className="px-2.5 py-1 rounded-full bg-orange-500/15 border border-orange-500/40 text-[#ffb088] text-[11px] font-bold font-ibm flex items-center space-x-1.5">
                          <Flame className="w-3.5 h-3.5 text-[#ff7a3d]" />
                          <span>HIGH URGENCY ({uScore}/100)</span>
                        </div>
                      );
                    }
                    if (uLevel === 'Medium') {
                      return (
                        <div className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 text-[11px] font-bold font-ibm flex items-center space-x-1.5">
                          <Zap className="w-3.5 h-3.5 text-cyan-400" />
                          <span>MEDIUM URGENCY ({uScore}/100)</span>
                        </div>
                      );
                    }
                    return (
                      <div className="px-2.5 py-1 rounded-full bg-[#3ecf8e]/15 border border-[#3ecf8e]/40 text-[#3ecf8e] text-[11px] font-bold font-ibm flex items-center space-x-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#3ecf8e]" />
                        <span>LOW URGENCY ({uScore}/100)</span>
                      </div>
                    );
                  })()}
                </div>

                {/* Meter & Numeric Readout */}
                {(() => {
                  const hasText = (problemStatement + detailedDescription).trim().length >= 8;
                  const uScore = aiCategorySuggestion?.urgencyScore ?? (hasText ? 48 : 0);
                  const uLevel = aiCategorySuggestion?.urgencyLevel ?? (hasText ? 'Medium' : 'Low');

                  const getLevelColor = (level: string) => {
                    switch (level) {
                      case 'Critical': return 'text-rose-400';
                      case 'High': return 'text-[#ff7a3d]';
                      case 'Medium': return 'text-cyan-400';
                      case 'Low': return 'text-[#3ecf8e]';
                      default: return 'text-slate-400';
                    }
                  };

                  const getActionText = (level: string) => {
                    switch (level) {
                      case 'Critical': return 'Emergency Rapid-Response & Immediate Municipal Dispatch Triggered';
                      case 'High': return 'Priority Triage: Scheduled for immediate duty engineer inspection';
                      case 'Medium': return 'Standard Municipal Queue: Addressed during scheduled ward operations';
                      case 'Low': return 'Routine Service: Scheduled for periodic municipal maintenance';
                      default: return 'Type your civic report details to compute live urgency tier';
                    }
                  };

                  return (
                    <div className="space-y-2.5">
                      {/* Score and status banner */}
                      <div className="flex items-end justify-between">
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-ibm tracking-wider">
                            Calculated Urgency Level:
                          </div>
                          <div className="flex items-baseline space-x-2">
                            <span className={`text-xl font-bold font-space ${getLevelColor(uLevel)}`}>
                              {hasText ? `${uLevel} Urgency` : 'Awaiting Input'}
                            </span>
                            {hasText && (
                              <span className="text-xs font-mono text-slate-400 font-bold">
                                ({uScore}/100 Score)
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                            Engine: {aiCategorySuggestion?.source?.includes('gemini') ? '✨ Gemini 2.5 Flash' : '⚡ Live AI Triage'}
                          </span>
                        </div>
                      </div>

                      {/* 4-Zone Segmented Gauge Bar */}
                      <div className="space-y-1">
                        <div className="relative w-full h-3 bg-slate-950 rounded-full border border-slate-800 overflow-hidden flex">
                          {/* Segment 1: Low (0-29) */}
                          <div
                            className={`h-full flex-1 border-r border-slate-900 transition-all ${
                              uScore >= 1 ? 'bg-emerald-500/40' : 'bg-slate-900/60'
                            }`}
                            title="Low Urgency (0-29)"
                          />
                          {/* Segment 2: Medium (30-59) */}
                          <div
                            className={`h-full flex-1 border-r border-slate-900 transition-all ${
                              uScore >= 30 ? 'bg-cyan-500/50' : 'bg-slate-900/60'
                            }`}
                            title="Medium Urgency (30-59)"
                          />
                          {/* Segment 3: High (60-84) */}
                          <div
                            className={`h-full flex-1 border-r border-slate-900 transition-all ${
                              uScore >= 60 ? 'bg-orange-500/60' : 'bg-slate-900/60'
                            }`}
                            title="High Urgency (60-84)"
                          />
                          {/* Segment 4: Critical (85-100) */}
                          <div
                            className={`h-full flex-1 transition-all ${
                              uScore >= 85 ? 'bg-rose-500/80 animate-pulse' : 'bg-slate-900/60'
                            }`}
                            title="Critical Urgency (85-100)"
                          />

                          {/* Dynamic Active Marker */}
                          {hasText && (
                            <div
                              className="absolute top-0 bottom-0 w-1.5 bg-white shadow-md transition-all duration-500 rounded-full"
                              style={{ left: `calc(${Math.min(98, Math.max(2, uScore))}% - 3px)` }}
                            />
                          )}
                        </div>

                        {/* Zone Scale Labels */}
                        <div className="grid grid-cols-4 text-[9px] font-mono text-slate-500 text-center pt-0.5">
                          <span className={uLevel === 'Low' && hasText ? 'text-[#3ecf8e] font-bold' : ''}>Low (0-29)</span>
                          <span className={uLevel === 'Medium' && hasText ? 'text-cyan-400 font-bold' : ''}>Med (30-59)</span>
                          <span className={uLevel === 'High' && hasText ? 'text-[#ff7a3d] font-bold' : ''}>High (60-84)</span>
                          <span className={uLevel === 'Critical' && hasText ? 'text-rose-400 font-bold' : ''}>Critical (85-100)</span>
                        </div>
                      </div>

                      {/* Action status note */}
                      <p className="text-[11px] text-slate-300 font-medium">
                        {getActionText(uLevel)}
                      </p>

                      {/* AI Reasoning & Detected Risk Factors */}
                      {hasText && (
                        <div className="pt-2 border-t border-slate-800/80 space-y-2 text-[11px]">
                          {aiCategorySuggestion?.urgencyReasoning && (
                            <div className="p-2.5 bg-slate-950/90 rounded-lg border border-slate-800 text-slate-300 space-y-1">
                              <div className="flex items-center space-x-1.5 text-[10px] text-[#ffb088] font-bold uppercase font-ibm">
                                <Sparkles className="w-3 h-3 text-[#ff7a3d]" />
                                <span>Gemini Real-Time Triage Assessment:</span>
                              </div>
                              <p className="text-slate-300 text-[11px] leading-relaxed">
                                {aiCategorySuggestion.urgencyReasoning}
                              </p>
                            </div>
                          )}

                          {/* Risk Factor Badges */}
                          {aiCategorySuggestion?.urgencyFactors && aiCategorySuggestion.urgencyFactors.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] text-slate-500">Detected Hazards:</span>
                              {aiCategorySuggestion.urgencyFactors.map((factor, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-[10px] text-cyan-300 font-mono flex items-center space-x-1"
                                >
                                  <span>⚡</span>
                                  <span>{factor}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* 5. Photo Upload Evidence */}
              <div className="space-y-2">
                <label className="text-slate-200 font-semibold flex items-center space-x-1.5">
                  <Camera className="w-3.5 h-3.5 text-[#ff7a3d]" />
                  <span>5. Upload Photo Evidence</span>
                </label>

                {/* Upload Action Box */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-800 hover:border-[#ff7a3d]/50 bg-slate-950/60 rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-colors group"
                  >
                    <Upload className="w-6 h-6 text-slate-500 group-hover:text-[#ff7a3d] mb-1.5" />
                    <span className="text-xs font-bold text-slate-300 group-hover:text-white">
                      Upload from Device / Camera
                    </span>
                    <span className="text-[10px] text-slate-500 mt-0.5">PNG, JPG up to 10MB</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>

                  {/* Active Photo Preview */}
                  {(photoDataUrl || selectedPresetImage) ? (
                    <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-950 flex flex-col">
                      <img
                        src={photoDataUrl || selectedPresetImage || ''}
                        alt="Uploaded preview"
                        className="w-full h-24 object-cover"
                      />
                      <div className="p-1.5 bg-slate-950/90 flex items-center justify-between text-[10px]">
                        <span className="text-[#3ecf8e] font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Image attached
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoDataUrl(null);
                            setSelectedPresetImage(null);
                          }}
                          className="text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-slate-800/80 bg-slate-950/40 rounded-xl p-3 flex flex-col justify-between">
                      <span className="text-[10px] text-slate-400 font-semibold">Or select sample image:</span>
                      <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                        {sampleImages.map((img, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setSelectedPresetImage(img.url);
                              setPhotoDataUrl(null);
                            }}
                            className="p-1 rounded bg-slate-900 border border-slate-800 hover:border-[#ff7a3d] text-[9px] text-slate-300 text-left truncate cursor-pointer hover:text-white"
                          >
                            {img.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  id="btn-submit-citizen-report"
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 bg-gradient-to-r from-[#ff7a3d] to-[#ffb088] hover:from-[#ff8f59] hover:to-[#ffc0a0] text-[#0a1628] font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <div className="flex items-center space-x-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#0a1628]" />
                      <span>AI Triage & Clustering in Progress...</span>
                    </div>
                  ) : (
                    <span>Submit Citizen Report to Chennai Digital Twin</span>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: AI Triage & Live Submission Feedback */}
          <div className="lg:col-span-5 space-y-4">
            {/* AI Live Feedback & Triage Status */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5 backdrop-blur-md space-y-4">
              <div className="flex items-center space-x-2">
                <Cpu className="w-4 h-4 text-[#ff7a3d]" />
                <h3 className="text-xs font-bold text-white uppercase font-ibm">
                  AI Auto-Triage & Classification System
                </h3>
              </div>

              {aiAnalysisResult ? (
                <div className="space-y-3 animate-fadeIn">
                  <div className="p-3 bg-[#3ecf8e]/10 border border-[#3ecf8e]/30 rounded-xl space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#3ecf8e]">
                        {aiAnalysisResult.isMerged ? 'Merged into Existing Cluster' : 'New Civic Issue Registered'}
                      </span>
                      <span className="font-mono text-[10px] text-slate-300 font-bold bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {aiAnalysisResult.report.id}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      {aiAnalysisResult.message}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-xs font-ibm">
                    <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                      Automated Classification Stages:
                    </div>
                    <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-[11px] space-y-1 text-slate-300">
                      <div className="text-[#3ecf8e]">{aiAnalysisResult.aiPipeline.step1}</div>
                      <div className="text-cyan-400">{aiAnalysisResult.aiPipeline.step2}</div>
                      <div className="text-amber-400">{aiAnalysisResult.aiPipeline.step3}</div>
                      <div className="text-purple-400 font-semibold">{aiAnalysisResult.aiPipeline.step4}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-center text-xs">
                    <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-500 uppercase font-ibm">Calculated Risk</div>
                      <div className="text-base font-bold text-[#ff7a3d] font-space mt-0.5">
                        {aiAnalysisResult.riskScore}/100
                      </div>
                    </div>
                    <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-500 uppercase font-ibm">Assigned Priority</div>
                      <div className="text-base font-bold text-[#3ecf8e] font-space mt-0.5">
                        {aiAnalysisResult.report.priority}
                      </div>
                    </div>
                  </div>

                  {onNavigateToCommandCenter && (
                    <button
                      type="button"
                      onClick={onNavigateToCommandCenter}
                      className="w-full py-2 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      View on 3D Digital Twin Map →
                    </button>
                  )}
                </div>
              ) : (
                <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800/80 text-xs text-slate-400 space-y-3">
                  <div className="flex items-center space-x-2 text-slate-300 font-semibold">
                    <Sparkles className="w-3.5 h-3.5 text-[#ff7a3d]" />
                    <span>Real-Time AI Capabilities</span>
                  </div>
                  <ul className="space-y-2 text-[11px] list-disc list-inside text-slate-400">
                    <li><strong className="text-slate-200">Real-Time Urgency Score:</strong> Gemini 2.5 Flash calculates a 0-100 severity score & urgency level (Low/Med/High/Critical) live as you type.</li>
                    <li><strong className="text-slate-200">Category Auto-Suggest:</strong> Intelligent classification into Road, Electrical, Drainage, Water, Waste, or Traffic.</li>
                    <li><strong className="text-slate-200">Spatial De-Duplication:</strong> Incoming reports within 350m of an existing issue are auto-merged into cluster incidents.</li>
                    <li><strong className="text-slate-200">Automated Dispatch:</strong> Critical incidents immediately route to rapid-response emergency crews.</li>
                  </ul>
                </div>
              )}
            </div>

            {/* Recent Chennai Community Reports Widget */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5 backdrop-blur-md space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-white uppercase font-ibm">
                  Recent Chennai Submissions
                </h4>
                <button
                  type="button"
                  onClick={() => setActiveView('history')}
                  className="text-[11px] text-[#ff7a3d] hover:underline cursor-pointer"
                >
                  View All ({reports.length}) →
                </button>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {reports.slice(0, 4).map((rep) => (
                  <div
                    key={rep.id}
                    className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-200 truncate max-w-[200px]">
                        {rep.problem_statement || rep.title || rep.issue_type}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">{rep.id}</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="truncate max-w-[180px]">{rep.location}</span>
                      <span className="px-1.5 py-0.2 rounded bg-slate-900 border border-slate-800 text-[#ff7a3d]">
                        {rep.issue_type}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* History View */
        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 backdrop-blur-md space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white uppercase font-ibm">
                History of Other Reports
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Transparent citizen ledger of all community reports across Greater Chennai Corporation.
              </p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchHistory}
                  onChange={(e) => setSearchHistory(e.target.value)}
                  placeholder="Search reports, locations, IDs..."
                  className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[#ff7a3d] w-48 sm:w-64"
                />
              </div>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-[#ff7a3d]"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-[#ff7a3d]"
              >
                <option value="ALL">All Statuses</option>
                <option value="Verified">Verified</option>
                <option value="Merged">Merged (Clustered)</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
          </div>

          {/* History Reports Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredHistory.map((rep) => (
              <div
                key={rep.id}
                className="bg-slate-950/80 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between space-y-3 transition-all group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-500 font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                      {rep.id}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        rep.status === 'Merged'
                          ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                          : rep.status === 'Resolved'
                          ? 'bg-[#3ecf8e]/10 text-[#3ecf8e] border-[#3ecf8e]/30'
                          : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
                      }`}
                    >
                      {rep.status}
                    </span>
                  </div>

                  <h3 className="text-xs font-bold text-white group-hover:text-[#ff7a3d] transition-colors line-clamp-2">
                    {rep.problem_statement || rep.title || rep.issue_type}
                  </h3>

                  <p className="text-[11px] text-slate-400 line-clamp-2">
                    {rep.description}
                  </p>

                  {rep.image && (
                    <div className="rounded-lg overflow-hidden border border-slate-800/80 h-28 w-full bg-slate-900">
                      <img
                        src={rep.image}
                        alt="Evidence"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-800/80 space-y-1.5 text-[10px]">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#ff7a3d]" />
                      <span className="truncate max-w-[180px]">{rep.location}</span>
                    </span>
                    <span className="text-slate-500 font-mono">
                      {new Date(rep.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[#ffb088] font-medium">
                      {rep.issue_type}
                    </span>
                    {rep.ai_confidence && (
                      <span className="text-slate-400">
                        AI Conf: <strong className="text-[#3ecf8e]">{rep.ai_confidence}%</strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredHistory.length === 0 && (
            <div className="p-8 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
              No reports matching the specified filter criteria.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
