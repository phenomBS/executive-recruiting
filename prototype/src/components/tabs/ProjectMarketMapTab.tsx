import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Building2, 
  Users, 
  Search, 
  Filter, 
  Download, 
  Share2, 
  Link2, 
  FileText, 
  FileSpreadsheet, 
  Printer, 
  Eye, 
  Plus, 
  Check, 
  ExternalLink, 
  ShieldAlert, 
  Sparkles, 
  Clock, 
  MapPin, 
  TrendingUp, 
  DollarSign, 
  Flame, 
  ArrowRight, 
  X, 
  ChevronDown, 
  Layers, 
  Briefcase,
  SlidersHorizontal,
  Table,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  Network,
  Trash2
} from 'lucide-react';
import { Project } from '../../types';
import { withBasePath } from '../../context/RouterContext';
import { 
  ProjectMarketMapData, 
  MappedCompany, 
  MappedExecutive, 
  getMarketMapForProject, 
  generateMarketMapCsv 
} from '../../data/projectMarketMapData';
import { CompanyOrgChartViewer } from './CompanyOrgChartViewer';
import { AddTargetCompanyModal, PickedCandidate } from './AddTargetCompanyModal';
import * as Dialog from '@radix-ui/react-dialog';
import { ExportMarketMapModal, MarketMapExportChoices } from './ExportMarketMapModal';
import { buildMarketMapPdf } from '../../lib/marketMapPdf';
import { downloadBlob } from '../../lib/simplePdf';
import { TargetCompany, matchCompaniesToProject } from '../../data/projectTargetCompanies';
import { useRouter } from '../../context/RouterContext';
import { cn } from '../../lib/utils';

function SelectBox({ checked, indeterminate = false, onChange, label, className }: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate && !checked;
  }, [indeterminate, checked]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={label}
      className={cn('w-4 h-4 shrink-0 accent-(--color-secondary-200)', className)}
    />
  );
}

interface ProjectMarketMapTabProps {
  project: Project;
}

type ViewMode = 'matrix' | 'table' | 'orgcharts' | 'insights';
type TierFilter = 'All' | 'Tier 1' | 'Tier 2' | 'Tier 3' | 'Tier 4';
type MobilityFilter = 'All' | 'High' | 'Moderate';
type StatusFilter = 'All' | 'Clear Target' | 'Pipelined' | 'Approached' | 'In Dialogue' | 'Off-Limits';

export function ProjectMarketMapTab({ project }: ProjectMarketMapTabProps) {
  const router = useRouter();

  // Load initial data
  const initialData = useMemo(() => getMarketMapForProject(project), [project]);
  const [marketMapData, setMarketMapData] = useState<ProjectMarketMapData>(initialData);

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('matrix');
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('All');
  const [mobilityFilter, setMobilityFilter] = useState<MobilityFilter>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');

  // Modals & Popovers
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<'dossier' | 'orgcharts'>('dossier');
  const [previewExpandAllOrgs, setPreviewExpandAllOrgs] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [limitPreviewToSelection, setLimitPreviewToSelection] = useState(false);
  const [selectedCompanyIds, setSelectedCompanyIds] = useState<Set<string>>(new Set());
  const [selectedExecIds, setSelectedExecIds] = useState<Set<string>>(new Set());
  const [isAddCompanyModalOpen, setIsAddCompanyModalOpen] = useState(false);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [isAddExecutiveModalOpen, setIsAddExecutiveModalOpen] = useState(false);
  const [selectedCompanyForExec, setSelectedCompanyForExec] = useState<string>('');
  
  // Feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  // Auto-open presentation preview if URL has mode=presentation or preview=true
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const companyIds = (params.get('companies') || '').split(',').filter(Boolean);
    const execIds = (params.get('execs') || '').split(',').filter(Boolean);
    if (companyIds.length || execIds.length) {
      setSelectedCompanyIds(new Set(companyIds));
      setSelectedExecIds(new Set(execIds));
      setLimitPreviewToSelection(true);
      setIsPreviewOpen(true);
    } else if (params.get('mode') === 'presentation' || params.get('preview') === 'true') {
      setIsPreviewOpen(true);
    }
    if (params.get('view') === 'orgcharts') {
      setViewMode('orgcharts');
    }
  }, []);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Add Company Form State
  const [newCompany, setNewCompany] = useState({
    name: '',
    tier: 'Tier 1' as 'Tier 1' | 'Tier 2' | 'Tier 3' | 'Tier 4',
    industry: 'Enterprise Software & Cloud Platforms',
    stage: 'Pre-IPO Unicorn ($500M+ ARR)',
    headquarters: 'San Francisco, CA',
    employeeCount: '2,500+ FTEs',
    revenueScale: '$500M+ ARR',
    poachStatus: 'Clear Target' as const,
    poachReason: '',
    strategicRationale: ''
  });

  // Add Executive Form State
  const [newExecutive, setNewExecutive] = useState({
    name: '',
    role: project.parameters?.primaryTitle || project.title || 'Executive Lead',
    companyId: '',
    location: 'San Francisco, CA',
    tenureYears: '3.5',
    previousPedigree: '',
    mobilityScore: '88',
    mobilityCatalyst: 'Initial equity grant fully vested; open to pre-IPO executive mandate.',
    matchScore: '92',
    archetypeMatch: 'Scale Operator & Growth Leader',
    baseSalary: '$420,000',
    totalCash: '$680,000',
    equity: '$450,000 / yr',
    outreachStatus: 'Clear Target' as const,
    confidentialNotes: 'Identified via market intelligence graph.'
  });

  // Filtered companies & executives
  const filteredCompanies = useMemo(() => {
    return marketMapData.companies
      .filter(company => {
        if (tierFilter !== 'All' && company.tier !== tierFilter) return false;
        if (statusFilter === 'Off-Limits' && !company.poachStatus.includes('Restricted') && !company.poachStatus.includes('Do Not Poach')) {
          // If searching for off-limits, only show if company or exec is off-limits
          const hasOffLimitsExec = company.executives.some(e => e.outreachStatus === 'Off-Limits');
          if (!hasOffLimitsExec) return false;
        }

        // Search query filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const compMatches = company.name.toLowerCase().includes(q) ||
            company.industry.toLowerCase().includes(q) ||
            company.headquarters.toLowerCase().includes(q);
          const execMatches = company.executives.some(e => 
            e.name.toLowerCase().includes(q) ||
            e.role.toLowerCase().includes(q) ||
            e.previousPedigree.toLowerCase().includes(q)
          );
          if (!compMatches && !execMatches) return false;
        }

        return true;
      })
      .map(company => {
        // Filter executives inside company
        const filteredExecs = company.executives.filter(exec => {
          if (mobilityFilter === 'High' && exec.mobilityScore < 85) return false;
          if (mobilityFilter === 'Moderate' && (exec.mobilityScore >= 85 || exec.mobilityScore < 70)) return false;
          
          if (statusFilter !== 'All') {
            if (statusFilter === 'Clear Target' && exec.outreachStatus !== 'Clear Target') return false;
            if (statusFilter === 'Pipelined' && exec.outreachStatus !== 'Pipelined') return false;
            if (statusFilter === 'Approached' && exec.outreachStatus !== 'Approached') return false;
            if (statusFilter === 'In Dialogue' && exec.outreachStatus !== 'In Dialogue') return false;
            if (statusFilter === 'Off-Limits' && exec.outreachStatus !== 'Off-Limits') return false;
          }

          if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            const execMatches = exec.name.toLowerCase().includes(q) ||
              exec.role.toLowerCase().includes(q) ||
              exec.previousPedigree.toLowerCase().includes(q) ||
              company.name.toLowerCase().includes(q);
            if (!execMatches) return false;
          }

          return true;
        });

        return {
          ...company,
          executives: filteredExecs
        };
      })
      .filter(company => company.executives.length > 0 || !searchQuery.trim());
  }, [marketMapData, tierFilter, mobilityFilter, statusFilter, searchQuery]);

  // Flattened executives list for Table View
  const allFlattenedExecutives = useMemo(() => {
    const list: (MappedExecutive & { companyTier: string; companyStage: string; companyPoachStatus: string })[] = [];
    filteredCompanies.forEach(comp => {
      comp.executives.forEach(exec => {
        list.push({
          ...exec,
          companyTier: comp.tier,
          companyStage: comp.stage,
          companyPoachStatus: comp.poachStatus
        });
      });
    });
    return list;
  }, [filteredCompanies]);

  const presentationData = useMemo(() => {
    const companies = marketMapData.companies.flatMap(company => {
      const companyOn = selectedCompanyIds.has(company.id);
      const executives = company.executives.filter(exec => selectedExecIds.has(exec.id));
      if (!companyOn && executives.length === 0) return [];
      return [{ ...company, executives, executivesCount: executives.length }];
    });
    const executivesMapped = companies.reduce((sum, company) => sum + company.executives.length, 0);
    return {
      ...marketMapData,
      companies,
      scopeSummary: {
        ...marketMapData.scopeSummary,
        totalCompaniesMapped: companies.length,
        totalExecutivesMapped: executivesMapped,
      },
    };
  }, [marketMapData, selectedCompanyIds, selectedExecIds]);

  const canExport = selectedCompanyIds.size > 0 || selectedExecIds.size > 0;
  const shownCompanies = limitPreviewToSelection ? presentationData.companies : marketMapData.companies;
  const shownSummary = limitPreviewToSelection ? presentationData.scopeSummary : marketMapData.scopeSummary;
  const previewOrgCompanies = limitPreviewToSelection ? presentationData.companies : filteredCompanies;

  const recommendationsByTier = useMemo(() => {
    const onMap = new Set(marketMapData.companies.map(company => company.name.toLowerCase()));
    const groups: Record<'Tier 1' | 'Tier 2' | 'Tier 3' | 'Tier 4', TargetCompany[]> = {
      'Tier 1': [],
      'Tier 2': [],
      'Tier 3': [],
      'Tier 4': [],
    };
    matchCompaniesToProject(project, 24)
      .filter(company => !onMap.has(company.name.toLowerCase()))
      .forEach(company => {
        const stage = (company.stage || '').toLowerCase();
        const tier: keyof typeof groups = stage.startsWith('mega') || stage.startsWith('public')
          ? 'Tier 1'
          : stage.includes('pre-ipo')
            ? 'Tier 2'
            : stage.includes('series')
              ? 'Tier 3'
              : 'Tier 4';
        if (groups[tier].length < 4) groups[tier].push(company);
      });
    return groups;
  }, [project, marketMapData.companies]);

  // Selecting a company selects every candidate under it, and clearing it clears them.
  // A company stays selected only while all of its candidates are selected.
  const toggleCompany = (companyId: string) => {
    const company = filteredCompanies.find(item => item.id === companyId)
      ?? marketMapData.companies.find(item => item.id === companyId);
    const execIds = company ? company.executives.map(exec => exec.id) : [];
    const turningOn = !selectedCompanyIds.has(companyId);
    setSelectedCompanyIds(prev => {
      const next = new Set(prev);
      if (turningOn) next.add(companyId);
      else next.delete(companyId);
      return next;
    });
    setSelectedExecIds(prev => {
      const next = new Set(prev);
      execIds.forEach(id => (turningOn ? next.add(id) : next.delete(id)));
      return next;
    });
  };

  const toggleExec = (execId: string) => {
    const company = marketMapData.companies.find(item => item.executives.some(exec => exec.id === execId));
    const turningOn = !selectedExecIds.has(execId);
    const nextExecs = new Set(selectedExecIds);
    if (turningOn) nextExecs.add(execId);
    else nextExecs.delete(execId);
    setSelectedExecIds(nextExecs);
    if (company) {
      const allOn = company.executives.every(exec => nextExecs.has(exec.id));
      setSelectedCompanyIds(prev => {
        const next = new Set(prev);
        if (turningOn && allOn) next.add(company.id);
        if (!turningOn) next.delete(company.id);
        return next;
      });
    }
  };

  // Everything currently on screen (respects search and filters).
  const visibleCompanyIds = useMemo(() => filteredCompanies.map(company => company.id), [filteredCompanies]);
  const visibleExecIds = useMemo(
    () => filteredCompanies.flatMap(company => company.executives.map(exec => exec.id)),
    [filteredCompanies],
  );
  const visibleTotal = visibleCompanyIds.length + visibleExecIds.length;
  const visibleSelected =
    visibleCompanyIds.filter(id => selectedCompanyIds.has(id)).length +
    visibleExecIds.filter(id => selectedExecIds.has(id)).length;
  const allVisibleSelected = visibleTotal > 0 && visibleSelected === visibleTotal;
  const someVisibleSelected = visibleSelected > 0 && !allVisibleSelected;

  const toggleSelectAll = () => {
    const turningOn = !allVisibleSelected;
    setSelectedCompanyIds(prev => {
      const next = new Set(prev);
      visibleCompanyIds.forEach(id => (turningOn ? next.add(id) : next.delete(id)));
      return next;
    });
    setSelectedExecIds(prev => {
      const next = new Set(prev);
      visibleExecIds.forEach(id => (turningOn ? next.add(id) : next.delete(id)));
      return next;
    });
  };

  const removeCompany = (companyId: string) => {
    const company = marketMapData.companies.find(item => item.id === companyId);
    setMarketMapData(prev => {
      const companies = prev.companies.filter(item => item.id !== companyId);
      return {
        ...prev,
        companies,
        scopeSummary: {
          ...prev.scopeSummary,
          totalCompaniesMapped: companies.length,
          totalExecutivesMapped: companies.reduce((sum, item) => sum + item.executives.length, 0),
        },
      };
    });
    setSelectedCompanyIds(prev => {
      const next = new Set(prev);
      next.delete(companyId);
      return next;
    });
    setSelectedExecIds(prev => {
      const next = new Set(prev);
      company?.executives.forEach(exec => next.delete(exec.id));
      return next;
    });
    if (company) triggerToast(`Removed ${company.name} from the market map.`);
  };

  const removeExecutive = (companyId: string, execId: string) => {
    const exec = marketMapData.companies.find(company => company.id === companyId)?.executives.find(item => item.id === execId);
    setMarketMapData(prev => {
      const companies = prev.companies.map(company => {
        if (company.id !== companyId) return company;
        const executives = company.executives.filter(item => item.id !== execId);
        return { ...company, executives, executivesCount: executives.length };
      });
      return {
        ...prev,
        companies,
        scopeSummary: {
          ...prev.scopeSummary,
          totalExecutivesMapped: companies.reduce((sum, company) => sum + company.executives.length, 0),
        },
      };
    });
    setSelectedExecIds(prev => {
      const next = new Set(prev);
      next.delete(execId);
      return next;
    });
    if (exec) triggerToast(`Removed ${exec.name} from the market map.`);
  };

  const addMappedCompanies = (companies: TargetCompany[]) => {
    setMarketMapData(prev => {
      const names = new Set(prev.companies.map(company => company.name.toLowerCase()));
      const fresh = companies.filter(company => !names.has(company.name.toLowerCase()));
      return {
        ...prev,
        companies: [
          ...fresh.map(company => ({
            id: `mm-${company.id}`,
            name: company.name,
            tier: 'Tier 2' as const,
            tierLabel: 'Tier 2 — Added from your target companies',
            tierDescription: 'Added from your target companies.',
            industry: company.industry,
            stage: company.stage || 'Not specified',
            headquarters: company.headquarters,
            employeeCount: company.size,
            revenueScale: company.revenue,
            poachStatus: 'Clear Target' as const,
            executivesCount: 0,
            executives: [],
            strategicRationale: company.matchReason || 'Added from your target companies.',
            companyId: company.id,
          })),
          ...prev.companies,
        ],
        scopeSummary: {
          ...prev.scopeSummary,
          totalCompaniesMapped: prev.scopeSummary.totalCompaniesMapped + fresh.length,
        },
      };
    });
    triggerToast(companies.length === 1 ? `Added ${companies[0].name} to the market map.` : `Added ${companies.length} companies to the market map.`);
  };

  // -------------------------------------------------------------
  // Handlers for Export & Preview
  // -------------------------------------------------------------
  const handleCopyShareUrl = async () => {
    if (!canExport) return;
    const params = new URLSearchParams({
      tab: 'market-map',
      mode: 'presentation',
      companies: [...selectedCompanyIds].join(','),
      execs: [...selectedExecIds].join(','),
    });
    const shareUrl = `${window.location.origin}${withBasePath(`/projects/${project.id}`)}?${params.toString()}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setLinkCopied(true);
        triggerToast('Confidential presentation URL copied to clipboard!');
        setTimeout(() => setLinkCopied(false), 2500);
      }
    } catch {
      triggerToast('Presentation URL ready: ' + shareUrl);
    }
  };

  const handleDownloadCsv = () => {
    if (!canExport) return;
    const exportScope = {
      companies: selectedCompanyIds.size > 0,
      candidates: selectedExecIds.size > 0,
    };
    const csvContent = generateMarketMapCsv(presentationData, exportScope);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cleanTitle = (project.title || 'Market_Map').replace(/[^a-zA-Z0-9]/g, '_');
    link.setAttribute('download', `Market_Map_${cleanTitle}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    const what = selectedCompanyIds.size > 0 && selectedExecIds.size > 0
      ? 'the selected companies and candidates'
      : selectedCompanyIds.size > 0
        ? 'the selected companies'
        : 'the selected candidates';
    triggerToast(`Market map CSV of ${what} downloaded.`);
  };

  // Add Company Submit
  const handleAddCompanySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompany.name.trim()) return;

    const newCompanyObj: MappedCompany = {
      id: `mm-custom-comp-${Date.now()}`,
      name: newCompany.name.trim(),
      tier: newCompany.tier,
      tierLabel: `${newCompany.tier} — ${newCompany.tier === 'Tier 1' ? 'Direct Scale Competitors' : newCompany.tier === 'Tier 2' ? 'Adjacent Industry Leaders' : newCompany.tier === 'Tier 3' ? 'Scale-Up Disruptors' : 'Leadership Academies'}`,
      tierDescription: 'Target organization calibrated for executive talent extraction.',
      industry: newCompany.industry,
      stage: newCompany.stage,
      headquarters: newCompany.headquarters,
      employeeCount: newCompany.employeeCount,
      revenueScale: newCompany.revenueScale,
      poachStatus: newCompany.poachStatus,
      poachReason: newCompany.poachReason,
      executivesCount: 0,
      strategicRationale: newCompany.strategicRationale || 'Strategic source organization calibrated for leadership search parameters.',
      executives: []
    };

    setMarketMapData(prev => ({
      ...prev,
      companies: [newCompanyObj, ...prev.companies],
      scopeSummary: {
        ...prev.scopeSummary,
        totalCompaniesMapped: prev.scopeSummary.totalCompaniesMapped + 1
      }
    }));

    triggerToast(`Added "${newCompany.name}" to ${newCompany.tier}!`);
    setIsAddCompanyModalOpen(false);
    setNewCompany({
      name: '',
      tier: 'Tier 1',
      industry: 'Enterprise Software & Cloud Platforms',
      stage: 'Pre-IPO Unicorn ($500M+ ARR)',
      headquarters: 'San Francisco, CA',
      employeeCount: '2,500+ FTEs',
      revenueScale: '$500M+ ARR',
      poachStatus: 'Clear Target',
      poachReason: '',
      strategicRationale: ''
    });
  };

  // Add Executive Submit
  const handleAddExecutiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExecutive.name.trim() || !newExecutive.companyId) return;

    const parts = newExecutive.name.trim().split(' ');
    const firstName = parts[0];
    const lastName = parts.slice(1).join(' ') || firstName;

    const targetCompany = marketMapData.companies.find(c => c.id === newExecutive.companyId);
    if (!targetCompany) return;

    const newExecObj: MappedExecutive = {
      id: `mm-custom-exec-${Date.now()}`,
      name: newExecutive.name.trim(),
      firstName,
      lastName,
      avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&q=80`,
      role: newExecutive.role.trim(),
      companyId: targetCompany.id,
      companyName: targetCompany.name,
      location: newExecutive.location,
      metroArea: newExecutive.location.split(',')[0],
      tenureYears: parseFloat(newExecutive.tenureYears) || 3.0,
      tenureFormatted: `${newExecutive.tenureYears} yrs`,
      previousPedigree: newExecutive.previousPedigree || 'Proven enterprise leadership pedigree',
      mobilityScore: parseInt(newExecutive.mobilityScore, 10) || 85,
      mobilityLevel: parseInt(newExecutive.mobilityScore, 10) >= 85 ? 'High' : 'Moderate',
      mobilityCatalyst: newExecutive.mobilityCatalyst,
      matchScore: parseInt(newExecutive.matchScore, 10) || 92,
      archetypeMatch: newExecutive.archetypeMatch,
      estimatedComp: {
        baseSalary: newExecutive.baseSalary,
        totalCash: newExecutive.totalCash,
        equity: newExecutive.equity
      },
      outreachStatus: newExecutive.outreachStatus,
      confidentialNotes: newExecutive.confidentialNotes,
      reportsTo: 'Executive Committee'
    };

    setMarketMapData(prev => ({
      ...prev,
      companies: prev.companies.map(c => {
        if (c.id === targetCompany.id) {
          return {
            ...c,
            executivesCount: c.executivesCount + 1,
            executives: [newExecObj, ...c.executives]
          };
        }
        return c;
      }),
      scopeSummary: {
        ...prev.scopeSummary,
        totalExecutivesMapped: prev.scopeSummary.totalExecutivesMapped + 1
      }
    }));

    triggerToast(`Added ${newExecutive.name} to ${targetCompany.name}!`);
    setIsAddExecutiveModalOpen(false);
  };

  const handleUpdateExecStatus = (execId: string, companyId: string, newStatus: MappedExecutive['outreachStatus']) => {
    setMarketMapData(prev => ({
      ...prev,
      companies: prev.companies.map(c => {
        if (c.id === companyId) {
          return {
            ...c,
            executives: c.executives.map(e => {
              if (e.id === execId) {
                return { ...e, outreachStatus: newStatus };
              }
              return e;
            })
          };
        }
        return c;
      })
    }));
    triggerToast(`Updated status to "${newStatus}"`);
  };

  const handleExport = ({ format, name, clientLogo, companyLogo }: MarketMapExportChoices) => {
    if (!canExport) return;
    if (format === "csv") {
      handleDownloadCsv();
      return;
    }
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "market-map";
    downloadBlob(buildMarketMapPdf(presentationData, { title: name, projectTitle: project.title, clientLogo, companyLogo }), `${slug}.pdf`);
    triggerToast(`Market map PDF with ${presentationData.companies.length} ${presentationData.companies.length === 1 ? "company" : "companies"} downloaded.`);
  };

  return (
    <div className="flex flex-col h-full bg-(--bg-default) w-full min-h-[600px] relative pb-16">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-slideUp text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. EXECUTIVE HEADER & ACTIONS */}
      {/* ========================================================================= */}
      <div className="bg-(--bg-default) pb-6 shrink-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm text-(--text-default)">
              <span>Executive search</span>
              <span>·</span>
              <span className="font-semibold text-(--text-strong)">{project.title}</span>
              <span>·</span>
              <span>{marketMapData.calibrationDate}</span>
            </div>
            <h2 className="m-0! mt-1! text-2xl! font-bold text-(--text-strong)">
              Market map
            </h2>
            <p className="text-sm text-(--text-default) m-0! mt-1! max-w-3xl">
              Companies and candidates mapped for {project.company || 'this search'}.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            
            {/* Preview Presentation Option (Requirement 2) */}
            <button type="button" onClick={() => { setLimitPreviewToSelection(false); setIsPreviewOpen(true); }} className="phx-btn" data-variant="secondary">
              <Eye className="w-4 h-4" aria-hidden="true" />
              Preview presentation
            </button>

            {/* Export Menu Dropdown (Requirement 2) */}
            <span className="inline-flex" data-tooltip={canExport ? undefined : 'Select companies or candidates to include in the market map'}>
              <button
                type="button"
                disabled={!canExport}
                onClick={() => setShowExportDialog(true)}
                className="phx-btn"
                data-variant="secondary"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Generate market map
              </button>
            </span>

            {/* Add Target Company */}
            <button type="button" onClick={() => setShowAddPicker(true)} className="phx-btn" data-variant="primary">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add company/candidate
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2. RECRUITER SCOPE & CALIBRATION METRICS STRIP */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-2 gap-3 mt-5 max-w-xl">
          <div className="rounded-xl p-3 border border-(--border-light) bg-(--bg-default)">
            <span className="text-sm font-semibold text-(--text-default) block">Companies</span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-bold text-(--text-strong)">{marketMapData.scopeSummary.totalCompaniesMapped}</span>
              <span className="text-sm text-(--text-subtle)">mapped</span>
            </div>
          </div>
          <div className="rounded-xl p-3 border border-(--border-light) bg-(--bg-default)">
            <span className="text-sm font-semibold text-(--text-default) block">Candidates</span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-bold text-(--text-strong)">{marketMapData.scopeSummary.totalExecutivesMapped}</span>
              <span className="text-sm text-(--text-subtle)">mapped</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. TOOLBAR CONTROLS & FILTERS */}
      {/* ========================================================================= */}
      <div className="bg-(--bg-default) shrink-0">
        <div role="tablist" aria-label="Market map view" className="gap-2">
          {([
            ['matrix', 'Matrix', Layers],
            ['table', 'Ledger', Table],
            ['orgcharts', 'Org charts', Network],
            ['insights', 'Analytics', BarChart3],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={viewMode === id}
              onClick={() => setViewMode(id)}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div className="py-5 flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-72 max-w-md">
            <label className="phx-label block" htmlFor="market-map-search">Search</label>
            <div className="phx-input-icon">
              <Search aria-hidden="true" />
              <input
                id="market-map-search"
                type="search"
                placeholder="Companies, candidates, or pedigree"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
                style={{ paddingLeft: 'calc(var(--spacing-xl) + 16px + var(--spacing-lg))' }}
              />
            </div>
          </div>

          <div>
            <label className="phx-label block" htmlFor="market-map-tier">Tier</label>
            <select
              id="market-map-tier"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as TierFilter)}
              className="w-auto!"
            >
              <option value="All">All tiers</option>
              <option value="Tier 1">Tier 1</option>
              <option value="Tier 2">Tier 2</option>
              <option value="Tier 3">Tier 3</option>
              <option value="Tier 4">Tier 4</option>
            </select>
          </div>

          <div>
            <label className="phx-label block" htmlFor="market-map-mobility">Mobility</label>
            <select
              id="market-map-mobility"
              value={mobilityFilter}
              onChange={(e) => setMobilityFilter(e.target.value as MobilityFilter)}
              className="w-auto!"
            >
              <option value="All">All</option>
              <option value="High">High</option>
              <option value="Moderate">Moderate</option>
            </select>
          </div>

          <div>
            <label className="phx-label block" htmlFor="market-map-outreach">Outreach</label>
            <select
              id="market-map-outreach"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="w-auto!"
            >
              <option value="All">All statuses</option>
              <option value="Clear Target">Clear target</option>
              <option value="In Dialogue">In dialogue</option>
              <option value="Pipelined">Pipelined</option>
              <option value="Approached">Approached</option>
              <option value="Off-Limits">Off-limits</option>
            </select>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. MAIN CONTENT AREA */}
      {/* ========================================================================= */}
      <div className="py-6 flex-1 overflow-y-auto">
        
        {filteredCompanies.length > 0 && (viewMode === 'matrix' || viewMode === 'table') && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-(--border-light) bg-(--bg-neutral-soft) px-4 py-3">
            <SelectBox
              checked={allVisibleSelected}
              indeterminate={someVisibleSelected}
              onChange={toggleSelectAll}
              label="Select all companies and candidates"
            />
            <span className="text-sm font-semibold text-(--text-strong)">Select all</span>
            <span className="text-sm text-(--text-default)">
              {visibleSelected === 0
                ? `${visibleCompanyIds.length} ${visibleCompanyIds.length === 1 ? 'company' : 'companies'} and ${visibleExecIds.length} ${visibleExecIds.length === 1 ? 'candidate' : 'candidates'}`
                : `${selectedCompanyIds.size} ${selectedCompanyIds.size === 1 ? 'company' : 'companies'} and ${selectedExecIds.size} ${selectedExecIds.size === 1 ? 'candidate' : 'candidates'} selected`}
            </span>
          </div>
        )}

        {/* EMPTY STATE */}
        {filteredCompanies.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center max-w-lg mx-auto shadow-sm my-8">
            <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">No Target Companies Matched</h3>
            <p className="text-xs text-slate-500 mt-1">
              Adjust your search keywords, tier filters, or flight risk settings to see mapped enterprise talent.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setTierFilter('All');
                setMobilityFilter('All');
                setStatusFilter('All');
              }}
              className="mt-4 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* VIEW 1: MATRIX VIEW (COMPANY & TIER GROUPED PRESENTATION) */}
        {/* ------------------------------------------------------------- */}
        {viewMode === 'matrix' && filteredCompanies.length > 0 && (
          <div className="space-y-8">
            {marketMapData.tiers.map(tier => {
              if (tierFilter !== 'All' && tier.tierId !== tierFilter) return null;

              const companiesInTier = filteredCompanies.filter(c => c.tier === tier.tierId);
              if (companiesInTier.length === 0) return null;

              return (
                <div key={tier.tierId} className="space-y-4">
                  
                  {/* Tier Section Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-200 gap-2">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-base font-bold text-slate-900 tracking-tight">
                        {tier.name}
                      </h3>
                      <span className="text-xs font-medium text-slate-500">
                        ({companiesInTier.length} {companiesInTier.length === 1 ? 'company' : 'companies'} · {companiesInTier.reduce((acc, c) => acc + c.executives.length, 0)} leaders)
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 font-normal max-w-md text-right hidden sm:inline">
                      {tier.description}
                    </span>
                  </div>

                  {/* Grid of Company Containers */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {companiesInTier.map(company => (
                      <div 
                        key={company.id}
                        className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col transition-all hover:border-slate-300"
                      >
                        {/* Company Card Header */}
                        <div className="p-4 sm:p-5 border-b border-(--border-faint) flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <SelectBox
                                checked={selectedCompanyIds.has(company.id)}
                                indeterminate={company.executives.some(exec => selectedExecIds.has(exec.id))}
                                onChange={() => toggleCompany(company.id)}
                                label={`Select ${company.name} and its candidates`}
                              />
                              <h4 className="m-0! text-base! leading-6! font-bold text-(--text-strong) truncate">{company.name}</h4>
                              <span className="phx-tag shrink-0">
                                {company.poachStatus === 'Clear Target' ? 'Clear target' : company.poachStatus}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCompanyForExec(company.id);
                                  setNewExecutive(prev => ({ ...prev, companyId: company.id }));
                                  setIsAddExecutiveModalOpen(true);
                                }}
                                className="phx-btn"
                                data-variant="secondary"
                                data-size="sm"
                              >
                                <Plus className="w-4 h-4" aria-hidden="true" /> Add leader
                              </button>
                              <button
                                type="button"
                                onClick={() => removeCompany(company.id)}
                                className="phx-btn"
                                data-variant="tertiary"
                                data-size="sm"
                                aria-label={`Remove ${company.name}`}
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                          <p className="m-0! text-sm text-(--text-default)">
                            {company.industry} · {company.headquarters} · {company.stage}
                          </p>
                          <p className="m-0! text-sm text-(--text-default)">{company.strategicRationale}</p>
                          {company.poachReason && (
                            <p className="m-0! text-sm text-(--text-strong) flex items-center gap-1.5">
                              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                              {company.poachReason}
                            </p>
                          )}
                        </div>

                        <div className="p-4 sm:p-5 flex-1 flex flex-col gap-5">
                          {company.executives.length === 0 ? (
                            <p className="m-0! text-center py-6 text-sm text-(--text-subtle)">
                              No executives mapped yet.
                            </p>
                          ) : (
                            company.executives.map(exec => (
                              <div key={exec.id} className="flex flex-col gap-2 border-t border-(--border-faint) pt-5 first:border-0 first:pt-0">
                                <div className="flex items-center justify-between gap-3">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={selectedExecIds.has(exec.id)}
                                      onChange={() => toggleExec(exec.id)}
                                      aria-label={`Select ${exec.name}`}
                                      className="w-4 h-4 shrink-0 accent-(--color-secondary-200)"
                                    />
                                    {exec.avatarUrl ? (
                                      <img
                                        src={exec.avatarUrl}
                                        alt=""
                                        className="w-10 h-10 rounded-full object-cover border border-(--border-light) shrink-0"
                                      />
                                    ) : (
                                      <div className="w-10 h-10 rounded-full bg-(--bg-neutral-soft) text-(--text-strong) font-bold flex items-center justify-center text-sm shrink-0">
                                        {exec.firstName[0]}{exec.lastName[0]}
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2">
                                        {exec.candidateId ? (
                                          <button
                                            type="button"
                                            onClick={() => router.navigateToView('candidates', { candidateId: exec.candidateId })}
                                            className="font-bold text-sm text-(--text-strong) leading-6 hover:underline text-left truncate"
                                          >
                                            {exec.name}
                                          </button>
                                        ) : (
                                          <span className="font-bold text-sm text-(--text-strong) leading-6 truncate">{exec.name}</span>
                                        )}
                                        <span className="phx-tag shrink-0">EMI {exec.mobilityScore}</span>
                                      </div>
                                      <div className="text-sm text-(--text-default) truncate">{exec.role}</div>
                                    </div>
                                  </div>
                                  <div className="ml-auto flex shrink-0 items-center justify-end gap-1">
                                    <select
                                      value={exec.outreachStatus}
                                      aria-label={`Outreach status for ${exec.name}`}
                                      onChange={(e) => handleUpdateExecStatus(exec.id, company.id, e.target.value as any)}
                                      className="w-44!"
                                      style={{ paddingRight: '2.75rem' }}
                                    >
                                      <option value="Clear Target">Clear target</option>
                                      <option value="In Dialogue">In dialogue</option>
                                      <option value="Pipelined">Pipelined</option>
                                      <option value="Approached">Approached</option>
                                      <option value="Benchmark Only">Benchmark only</option>
                                      <option value="Off-Limits">Off-limits</option>
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => removeExecutive(company.id, exec.id)}
                                      className="phx-btn"
                                      data-variant="tertiary"
                                      data-size="sm"
                                      aria-label={`Remove ${exec.name}`}
                                    >
                                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                                    </button>
                                  </div>
                                </div>
                                <p className="m-0! text-sm text-(--text-default)">
                                  {exec.tenureFormatted} in role · {exec.location} · {exec.estimatedComp.baseSalary} base
                                </p>
                                <p className="m-0! text-sm text-(--text-default)">{exec.mobilityCatalyst}</p>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ))}
                    {recommendationsByTier[tier.tierId].length > 0 && (
                      <section className="rounded-xl border border-(--border-light) bg-(--bg-neutral-soft) p-4" aria-label={`Recommended companies for ${tier.name}`}>
                        <h4 className="m-0! text-sm! font-semibold text-(--text-subtle)">Recommended companies</h4>
                        <ul className="m-0 mt-2 list-none p-0">
                          {recommendationsByTier[tier.tierId].map(company => (
                            <li key={company.id} className="border-t border-(--border-light) py-2.5 first:border-t-0">
                              <div className="flex items-baseline justify-between gap-3">
                                <p className="m-0! min-w-0 text-sm text-(--text-subtle)">
                                  <span className="font-semibold text-(--text-default)">{company.name}</span>
                                  {' — '}
                                  {company.matchReason}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => addMappedCompanies([company])}
                                  className="shrink-0 cursor-pointer border-0 bg-transparent p-0 text-sm text-(--text-subtle) underline"
                                >
                                  Add
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {/* ------------------------------------------------------------- */}
        {/* VIEW 2: TALENT LEDGER (DENSE GRANULAR EXECUTIVE TABLE) */}
        {/* ------------------------------------------------------------- */}
        {viewMode === 'table' && (
          <>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Full Market Talent Ledger</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Granular listing of all {allFlattenedExecutives.length} calibrated executives across target organizations.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={!canExport}
                className="phx-btn"
                data-variant="secondary"
                data-size="sm"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Export to CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">
                      <SelectBox
                        checked={allVisibleSelected}
                        indeterminate={someVisibleSelected}
                        onChange={toggleSelectAll}
                        label="Select all companies and candidates"
                      />
                    </th>
                    <th className="py-3 px-4">Executive Leader</th>
                    <th className="py-3 px-4">Target Company</th>
                    <th className="py-3 px-4">Tier</th>
                    <th className="py-3 px-4">Current Role</th>
                    <th className="py-3 px-4">Tenure</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Mobility (EMI)</th>
                    <th className="py-3 px-4">Fit Match</th>
                    <th className="py-3 px-4">Est. Comp</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allFlattenedExecutives.map(exec => (
                    <tr key={exec.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedExecIds.has(exec.id)}
                          onChange={() => toggleExec(exec.id)}
                          aria-label={`Select ${exec.name}`}
                          className="w-4 h-4 accent-(--color-secondary-200)"
                        />
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          {exec.avatarUrl ? (
                            <img src={exec.avatarUrl} alt={exec.name} className="w-7 h-7 rounded-full object-cover shrink-0" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-[10px] shrink-0">
                              {exec.firstName[0]}{exec.lastName[0]}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-900">{exec.name}</div>
                            <div className="text-[10px] text-slate-400">{exec.previousPedigree.split(',')[0]}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-medium text-slate-800">
                        <div className="flex items-center gap-2">
                          <SelectBox
                            checked={selectedCompanyIds.has(exec.companyId)}
                            indeterminate={allFlattenedExecutives.some(e => e.companyId === exec.companyId && selectedExecIds.has(e.id))}
                            onChange={() => toggleCompany(exec.companyId)}
                            label={`Select ${exec.companyName} and its candidates`}
                          />
                          <div>
                            <div>{exec.companyName}</div>
                            <div className="text-[10px] text-slate-400">{exec.companyStage}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-700 text-[11px]">{exec.companyTier}</span>
                      </td>

                      <td className="py-3 px-4 text-slate-700 font-medium">
                        <div>{exec.role}</div>
                        <div className="text-[10px] text-purple-700 font-semibold">{exec.archetypeMatch}</div>
                      </td>

                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {exec.tenureFormatted}
                      </td>

                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {exec.location}
                      </td>

                      <td className="py-3 px-4">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[11px] font-bold",
                          exec.mobilityScore >= 85 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"
                        )}>
                          {exec.mobilityScore}%
                        </span>
                      </td>

                      <td className="py-3 px-4 font-bold text-purple-700">
                        {exec.matchScore}%
                      </td>

                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {exec.estimatedComp.baseSalary}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold",
                          exec.outreachStatus === 'Clear Target' ? "bg-emerald-50 text-emerald-800 border border-emerald-200" :
                          exec.outreachStatus === 'In Dialogue' ? "bg-purple-50 text-purple-800 border border-purple-200" :
                          exec.outreachStatus === 'Pipelined' ? "bg-blue-50 text-blue-800 border border-blue-200" :
                          exec.outreachStatus === 'Off-Limits' ? "bg-red-50 text-red-800 border border-red-200" :
                          "bg-slate-100 text-slate-700"
                        )}>
                          {exec.outreachStatus}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {exec.candidateId ? (
                            <button
                              type="button"
                              onClick={() => router.navigateToView('candidates', { candidateId: exec.candidateId })}
                              className="text-sm font-semibold text-(--text-strong) underline"
                            >
                              Profile
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => removeExecutive(exec.companyId, exec.id)}
                            className="phx-btn"
                            data-variant="tertiary"
                            data-size="sm"
                            aria-label={`Remove ${exec.name}`}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          </>
        )}

        {/* ------------------------------------------------------------- */}
        {/* VIEW 3: COMPANY ORG CHARTS & REPORTING HIERARCHIES */}
        {/* ------------------------------------------------------------- */}
        {viewMode === 'orgcharts' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 uppercase tracking-wider">
                    Organizational Intelligence
                  </span>
                  <span className="text-xs text-slate-400">·</span>
                  <span className="text-xs font-semibold text-slate-600">
                    {filteredCompanies.length} Target Enterprises Visualized
                  </span>
                </div>
                <h3 className="font-extrabold text-base text-slate-900 mt-1 flex items-center gap-2">
                  <Network className="w-5 h-5 text-purple-600" />
                  Target Company Org Charts & Reporting Lines
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
                  Visual corporate hierarchies mapping reporting lines directly to the CEO, peer C-Suite, and VP-level successor benches. Calibrated mandate candidates are highlighted in purple with match scores.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => {
                    setSelectedCompanyForExec(filteredCompanies[0]?.id || '');
                    setIsAddExecutiveModalOpen(true);
                  }}
                  className="px-3 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-purple-700" />
                  <span>Map Leader to Tree</span>
                </button>
                <button
                  onClick={() => {
                    setPreviewTab('orgcharts');
                    setIsPreviewOpen(true);
                  }}
                  className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Eye className="w-3.5 h-3.5 text-purple-300" />
                  <span>Preview in Dossier</span>
                </button>
              </div>
            </div>

            <CompanyOrgChartViewer companies={filteredCompanies} />
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* VIEW 4: MARKET INSIGHTS & COMPENSATION REALITY CHECK */}
        {/* ------------------------------------------------------------- */}
        {viewMode === 'insights' && (
          <div className="space-y-6">
            
            {/* Top Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Compensation Spread */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    Compensation Reality Check
                  </h4>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Market Calibrated</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-500">25th Percentile Base</span>
                      <span className="font-bold text-slate-900">$380,000</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className="bg-emerald-500 h-2 rounded-full w-[40%]" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-500">Median Market Base</span>
                      <span className="font-bold text-slate-900">$435,000</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className="bg-emerald-600 h-2 rounded-full w-[65%]" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-500">75th Percentile Base</span>
                      <span className="font-bold text-slate-900">$510,000</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className="bg-emerald-700 h-2 rounded-full w-[90%]" />
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                  Client budget ceiling of {project.parameters?.maxBaseBudget ? `$${Math.round(project.parameters.maxBaseBudget / 1000)}k` : '$500k'} provides sufficient head-room to attract top Tier-1 talent.
                </div>
              </div>

              {/* Mobility Catalyst Distribution */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Flame className="w-4 h-4 text-amber-500" />
                    Mobility Catalysts & Flight Risk
                  </h4>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">Q3/Q4 Pulse</span>
                </div>
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                    <span className="text-slate-700">4-Year Equity Vesting Cliffs</span>
                    <span className="font-bold text-emerald-700">62% of cohort</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                    <span className="text-slate-700">IPO Postponement Fatigue</span>
                    <span className="font-bold text-amber-700">24% of cohort</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                    <span className="text-slate-700">Executive Reorg / Transition</span>
                    <span className="font-bold text-blue-700">14% of cohort</span>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                  Ideal timing window: 70% of mapped leaders have exceeded 3.2 years of continuous tenure in current chair.
                </div>
              </div>

              {/* Governance & Off-Limits Exposure */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-blue-600" />
                    Off-Limits & Governance Cleanliness
                  </h4>
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">Compliance Check</span>
                </div>
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                    <span className="text-slate-700">Clear Target Organizations</span>
                    <span className="font-bold text-emerald-700">{marketMapData.scopeSummary.clearTargetsCount} of {marketMapData.companies.length}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                    <span className="text-slate-700">Board / Partner Restrictions</span>
                    <span className="font-bold text-amber-700">{marketMapData.scopeSummary.offLimitsCount} organizations</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                    <span className="text-slate-700">Sourcing Clearance Rate</span>
                    <span className="font-bold text-slate-900">82% Clear Run-Rate</span>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                  Alphabet (Google) flagged for confidential board review prior to direct approaches. All Tier-1 and Tier-2 targets clear of poach covenants.
                </div>
              </div>

            </div>

            {/* Recruiter Strategy Synthesis */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
              <h4 className="font-bold text-slate-900 text-sm mb-3">Executive Recruiter Mandate Synthesis</h4>
              <div className="prose prose-sm text-slate-600 text-xs leading-relaxed space-y-2">
                <p>
                  <strong>Mandate Overview:</strong> Sourcing for <strong>{project.title}</strong> at {project.company || 'Executive Search Practice'} is calibrated across {marketMapData.scopeSummary.totalCompaniesMapped} target enterprises representing $150M to $10B+ revenue scale. The core focus centers on leaders who have navigated high-growth capital rounds, modern enterprise operational metrics, and public market governance.
                </p>
                <p>
                  <strong>Recommended Approach:</strong> Lead outreach sequence with Tier-1 targets (Stripe, Datadog, Snowflake) where compensation benchmarks align with client budget parameters and vesting cliff catalysts offer immediate conversational openings. Leverage confidential blind teasers to protect market discretion.
                </p>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* ========================================================================= */}
      {/* 5. PRESENTATION PREVIEW */}
      {/* ========================================================================= */}
      <Dialog.Root open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 animate-fadeIn" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-(--bg-default) rounded-2xl shadow-2xl border border-(--border-light) w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col z-50 animate-scaleIn">
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-(--border-light) shrink-0">
              <div>
                <div className="flex items-center gap-3">
                  <Dialog.Title className="m-0! text-xl! font-bold text-(--text-strong)">Presentation preview</Dialog.Title>
                  <span className="phx-tag" data-tone="classification">Read-only</span>
                </div>
                <Dialog.Description className="text-sm text-(--text-default) m-0! mt-1!">
                  {shownSummary.totalCompaniesMapped} {shownSummary.totalCompaniesMapped === 1 ? 'company' : 'companies'} and {shownSummary.totalExecutivesMapped} {shownSummary.totalExecutivesMapped === 1 ? 'candidate' : 'candidates'} for {project.title}.
                </Dialog.Description>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={handleCopyShareUrl} disabled={!canExport} className="phx-btn" data-variant="secondary" data-size="sm">
                  {linkCopied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
                  {linkCopied ? 'Link copied' : 'Copy link'}
                </button>
                <button
                  type="button"
                  onClick={() => { setIsPreviewOpen(false); setShowExportDialog(true); }}
                  disabled={!canExport}
                  className="phx-btn"
                  data-variant="primary"
                  data-size="sm"
                >
                  <Download className="w-4 h-4" aria-hidden="true" /> Export
                </button>
                <Dialog.Close asChild>
                  <button type="button" className="phx-btn" data-variant="tertiary" data-size="sm" aria-label="Close">
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>
            </div>

            <div role="tablist" aria-label="Preview section" className="px-6 gap-2 shrink-0">
              <button type="button" role="tab" aria-selected={previewTab === 'dossier'} onClick={() => setPreviewTab('dossier')}>
                <Layers className="w-4 h-4" aria-hidden="true" /> Companies and candidates
              </button>
              <button type="button" role="tab" aria-selected={previewTab === 'orgcharts'} onClick={() => setPreviewTab('orgcharts')}>
                <Network className="w-4 h-4" aria-hidden="true" /> Org charts
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-6 py-6 space-y-6">
              {shownCompanies.length === 0 && (
                <p className="text-sm text-(--text-default) text-center py-10 m-0!">
                  Select companies or candidates on the market map to build the presentation.
                </p>
              )}

              {previewTab === 'dossier' && marketMapData.tiers.map(tier => {
                const comps = shownCompanies.filter(c => c.tier === tier.tierId);
                if (comps.length === 0) return null;
                return (
                  <section key={tier.tierId} className="space-y-3" aria-label={tier.name}>
                    <div className="flex items-baseline justify-between gap-3 border-b border-(--border-light) pb-2">
                      <h3 className="m-0! text-base! leading-6! font-bold text-(--text-strong)">{tier.name}</h3>
                      <span className="text-sm text-(--text-default)">{comps.length} {comps.length === 1 ? 'company' : 'companies'}</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {comps.map(comp => (
                        <div key={comp.id} className="rounded-xl border border-(--border-light) p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="m-0! text-base! leading-6! font-bold text-(--text-strong) truncate">{comp.name}</h4>
                            <span className="phx-tag shrink-0">{comp.poachStatus === 'Clear Target' ? 'Clear target' : comp.poachStatus}</span>
                          </div>
                          <p className="m-0! text-sm text-(--text-default)">{comp.stage} · {comp.headquarters}</p>
                          <p className="m-0! text-sm text-(--text-default)">{comp.strategicRationale}</p>
                          {comp.executives.length > 0 && (
                            <ul className="m-0 list-none p-0 pt-1">
                              {comp.executives.map(e => (
                                <li key={e.id} className="flex items-center justify-between gap-3 border-t border-(--border-light) py-2">
                                  <span className="min-w-0 text-sm">
                                    <span className="font-semibold text-(--text-strong)">{e.name}</span>
                                    <span className="text-(--text-default)"> · {e.role}</span>
                                  </span>
                                  <span className="phx-tag shrink-0">EMI {e.mobilityScore}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}

              {previewTab === 'orgcharts' && previewOrgCompanies.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="m-0! text-sm text-(--text-default)">
                      Reporting lines to the CEO for {previewOrgCompanies.length} {previewOrgCompanies.length === 1 ? 'company' : 'companies'}. Mapped candidates are highlighted.
                    </p>
                    <button
                      type="button"
                      onClick={() => setPreviewExpandAllOrgs(prev => !prev)}
                      className="phx-btn shrink-0"
                      data-variant="secondary"
                      data-size="sm"
                    >
                      {previewExpandAllOrgs ? 'Show one company at a time' : 'Show all companies'}
                    </button>
                  </div>
                  <CompanyOrgChartViewer companies={previewOrgCompanies} showAllMode={previewExpandAllOrgs} />
                </div>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ExportMarketMapModal
        isOpen={showExportDialog}
        onOpenChange={setShowExportDialog}
        defaultName={`${project.title} market map`}
        companyCount={selectedCompanyIds.size}
        candidateCount={selectedExecIds.size}
        onExport={handleExport}
        onShare={handleCopyShareUrl}
        linkCopied={linkCopied}
      />

      {/* ========================================================================= */}
      {/* 6. ADD TARGET COMPANY MODAL */}
      {/* ========================================================================= */}
      <AddTargetCompanyModal
        isOpen={showAddPicker}
        onOpenChange={setShowAddPicker}
        project={project}
        projectCompanyNames={marketMapData.companies.map(c => c.name)}
        projectCandidateNames={marketMapData.companies.flatMap(c => c.executives.map(e => e.name))}
        onAdd={addMappedCompanies}
        onAddCandidates={(picks: PickedCandidate[]) => {
          setMarketMapData(prev => {
            const companies = prev.companies.map(c => ({ ...c, executives: [...c.executives] }));
            let added = 0;
            picks.forEach(pick => {
              const name = `${pick.firstName} ${pick.lastName}`;
              let home = companies.find(c => c.name.toLowerCase() === pick.company.toLowerCase());
              if (!home) {
                home = {
                  id: `mm-${pick.id}`,
                  name: pick.company,
                  tier: 'Tier 2',
                  tierLabel: 'Tier 2 — Added with a candidate',
                  tierDescription: 'Added because a candidate works here.',
                  industry: 'Not specified',
                  stage: 'Not specified',
                  headquarters: pick.location,
                  employeeCount: 'Not specified',
                  revenueScale: 'Not specified',
                  poachStatus: 'Clear Target',
                  executivesCount: 0,
                  executives: [],
                  strategicRationale: pick.reason || 'Added with a candidate.',
                };
                companies.unshift(home);
              }
              if (home.executives.some(e => e.name.toLowerCase() === name.toLowerCase())) return;
              home.executives.push({
                id: `ex-${pick.id}`,
                name,
                firstName: pick.firstName,
                lastName: pick.lastName,
                role: pick.role,
                companyId: home.id,
                companyName: home.name,
                location: pick.location,
                metroArea: pick.location,
                tenureYears: 0,
                tenureFormatted: 'Not specified',
                previousPedigree: 'Not specified',
                mobilityScore: 70,
                mobilityLevel: 'Moderate',
                mobilityCatalyst: pick.reason || 'Added to this search.',
                matchScore: 70,
                archetypeMatch: pick.role,
                estimatedComp: { baseSalary: 'Not specified', totalCash: 'Not specified', equity: 'Not specified' },
                outreachStatus: 'Clear Target',
                confidentialNotes: '',
                candidateId: pick.id,
              });
              home.executivesCount = home.executives.length;
              added += 1;
            });
            return {
              ...prev,
              companies,
              scopeSummary: {
                ...prev.scopeSummary,
                totalCompaniesMapped: companies.length,
                totalExecutivesMapped: companies.reduce((sum, c) => sum + c.executives.length, 0),
              },
            };
          });
          triggerToast(picks.length === 1 ? `Added ${picks[0].firstName} ${picks[0].lastName} to the market map.` : `Added ${picks.length} candidates to the market map.`);
        }}
      />

      {isAddCompanyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 animate-scaleIn">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-slate-900">Add Target Company to Market Map</h3>
                <p className="text-xs text-slate-500 mt-0.5">Calibrate a new organization for executive extraction</p>
              </div>
              <button onClick={() => setIsAddCompanyModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCompanySubmit} className="space-y-4 pt-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Company Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Figma, Canva, Databricks..."
                  value={newCompany.name}
                  onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-purple-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Target Tier</label>
                  <select
                    value={newCompany.tier}
                    onChange={(e) => setNewCompany({ ...newCompany, tier: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none"
                  >
                    <option value="Tier 1">Tier 1 — Direct Scale Peer</option>
                    <option value="Tier 2">Tier 2 — Adjacent Industry</option>
                    <option value="Tier 3">Tier 3 — High-Growth Scale-Up</option>
                    <option value="Tier 4">Tier 4 — Leadership Academy</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Poach / Compliance</label>
                  <select
                    value={newCompany.poachStatus}
                    onChange={(e) => setNewCompany({ ...newCompany, poachStatus: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none"
                  >
                    <option value="Clear Target">Clear Target (Unrestricted)</option>
                    <option value="Restricted (Board)">Restricted (Board Covenant)</option>
                    <option value="Do Not Poach (Client)">Do Not Poach (Client Relationship)</option>
                    <option value="Caution (Commercial Partner)">Caution (Partner Relationship)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Headquarters</label>
                  <input
                    type="text"
                    placeholder="San Francisco, CA"
                    value={newCompany.headquarters}
                    onChange={(e) => setNewCompany({ ...newCompany, headquarters: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Stage / Revenue Scale</label>
                  <input
                    type="text"
                    placeholder="Pre-IPO ($500M ARR)"
                    value={newCompany.stage}
                    onChange={(e) => setNewCompany({ ...newCompany, stage: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Strategic Sourcing Rationale</label>
                <textarea
                  rows={2}
                  placeholder="Explain why this enterprise has high relevance for this mandate..."
                  value={newCompany.strategicRationale}
                  onChange={(e) => setNewCompany({ ...newCompany, strategicRationale: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-purple-600 focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddCompanyModalOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-lg font-semibold cursor-pointer"
                >
                  Add to Map
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. ADD EXECUTIVE TO COMPANY MODAL */}
      {/* ========================================================================= */}
      {isAddExecutiveModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 animate-scaleIn">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-slate-900">Map Executive Leader</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Adding to {marketMapData.companies.find(c => c.id === (newExecutive.companyId || selectedCompanyForExec))?.name || 'Target Company'}
                </p>
              </div>
              <button onClick={() => setIsAddExecutiveModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddExecutiveSubmit} className="space-y-4 pt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Executive Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Amanda Vance"
                    value={newExecutive.name}
                    onChange={(e) => setNewExecutive({ ...newExecutive, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-purple-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Current Title / Role</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SVP of Finance"
                    value={newExecutive.role}
                    onChange={(e) => setNewExecutive({ ...newExecutive, role: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-purple-600 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Target Company</label>
                  <select
                    value={newExecutive.companyId || selectedCompanyForExec}
                    onChange={(e) => setNewExecutive({ ...newExecutive, companyId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none"
                  >
                    {marketMapData.companies.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.tier})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tenure in Seat</label>
                  <input
                    type="text"
                    placeholder="e.g. 3.8 years"
                    value={newExecutive.tenureYears}
                    onChange={(e) => setNewExecutive({ ...newExecutive, tenureYears: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Mobility Indicator (EMI %)</label>
                  <input
                    type="number"
                    min="10"
                    max="99"
                    value={newExecutive.mobilityScore}
                    onChange={(e) => setNewExecutive({ ...newExecutive, mobilityScore: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Outreach Status</label>
                  <select
                    value={newExecutive.outreachStatus}
                    onChange={(e) => setNewExecutive({ ...newExecutive, outreachStatus: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none"
                  >
                    <option value="Clear Target">Clear Target</option>
                    <option value="In Dialogue">In Dialogue</option>
                    <option value="Pipelined">Pipelined</option>
                    <option value="Approached">Approached</option>
                    <option value="Benchmark Only">Benchmark Only</option>
                    <option value="Off-Limits">Off-Limits</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Mobility Catalyst / Flight Risk Driver</label>
                <input
                  type="text"
                  placeholder="e.g. 4-year vesting cliff; postponed IPO timeline"
                  value={newExecutive.mobilityCatalyst}
                  onChange={(e) => setNewExecutive({ ...newExecutive, mobilityCatalyst: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Previous Leadership Pedigree</label>
                <input
                  type="text"
                  placeholder="e.g. Ex-Goldman Sachs, ex-Twilio Finance Director"
                  value={newExecutive.previousPedigree}
                  onChange={(e) => setNewExecutive({ ...newExecutive, previousPedigree: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddExecutiveModalOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-lg font-semibold cursor-pointer"
                >
                  Map Executive
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
