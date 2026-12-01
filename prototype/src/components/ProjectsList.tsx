import React, { useMemo, useState } from 'react';
import { Project } from '../types';
import { Search, Filter, Calendar, User, CalendarPlus, Plus } from 'lucide-react';
import { CreateProjectChoice } from './CreateProjectChoice';
import { SearchAgentChat } from './SearchAgentChat';
import type { SearchAgentDraft } from '../lib/searchAgentDraft';
import { matchCompaniesToProject, saveProjectTargetCompanies } from '../data/projectTargetCompanies';
import { cn } from '../lib/utils';
import { isProjectLive, isProjectOpen, projectStatusLabel } from '../lib/projectStatus';
import { IntakeMeetingModal } from './IntakeMeetingModal';
import { ProjectParametersModal } from './ProjectParametersModal';

interface ProjectsListProps {
  projects: Project[];
  onSelectProject: (project: Project) => void;
  onAddProject?: (project: Project) => void;
}

type ProjectTab = 'all' | 'open' | 'mine' | 'closed' | 'executive';

function projectCode(id: string) {
  const n = Number(id.replace(/\D/g, '')) || 1;
  return `Pr-${10220 + n}`;
}

function endDate(project: Project) {
  const raw = project.parameters?.targetStartDate;
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function ProjectsList({ projects, onSelectProject, onAddProject }: ProjectsListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<ProjectTab>('all');
  const [showIntakeModal, setShowIntakeModal] = useState(false);
  const [createMode, setCreateMode] = useState<'closed' | 'choose' | 'chat' | 'manual' | 'form'>('closed');
  const [agentDraft, setAgentDraft] = useState<SearchAgentDraft | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [recruiterFilter, setRecruiterFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const recruiters = useMemo(
    () => Array.from(new Set(projects.map(project => project.leadRecruiter).filter(Boolean))),
    [projects]
  );

  const displayed = projects.filter(project => {
    if (activeTab === 'open' && !isProjectLive(project.status)) return false;
    if (activeTab === 'mine' && !(project.leadRecruiter === 'Brian Stepan' && isProjectLive(project.status))) return false;
    if (activeTab === 'closed' && isProjectLive(project.status)) return false;
    if (activeTab === 'executive' && project.type !== 'Executive Search') return false;
    if (recruiterFilter !== 'all' && project.leadRecruiter !== recruiterFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      project.title.toLowerCase().includes(q) ||
      project.leadRecruiter.toLowerCase().includes(q) ||
      (project.stage || '').toLowerCase().includes(q) ||
      project.type.toLowerCase().includes(q) ||
      projectCode(project.id).toLowerCase().includes(q)
    );
  });

  const isAllSelected = displayed.length > 0 && displayed.every(project => selectedIds.includes(project.id));
  const isSomeSelected = selectedIds.length > 0 && !isAllSelected;

  const tabs: { id: ProjectTab; label: string; count: number }[] = [
    { id: 'all', label: 'All Projects', count: projects.length },
    { id: 'open', label: 'Open Projects', count: projects.filter(p => isProjectLive(p.status)).length },
    { id: 'mine', label: 'My Projects', count: projects.filter(p => p.leadRecruiter === 'Brian Stepan' && isProjectLive(p.status)).length },
    { id: 'closed', label: 'Closed Projects', count: projects.filter(p => !isProjectLive(p.status)).length },
    { id: 'executive', label: 'Executive Search', count: projects.filter(p => p.type === 'Executive Search').length },
  ];

  return (
    <div className="p-8 max-w-[1600px] mx-auto w-full h-full flex flex-col relative">
      <CreateProjectChoice
        isOpen={createMode === 'choose'}
        onOpenChange={open => { if (!open) setCreateMode('closed'); }}
        onManual={() => setCreateMode('manual')}
        onAgent={() => setCreateMode('chat')}
      />
      <SearchAgentChat
        isOpen={createMode === 'chat'}
        onOpenChange={open => { if (!open) setCreateMode('closed'); }}
        onDraft={draft => {
          setAgentDraft(draft);
          setCreateMode('form');
        }}
      />
      <ProjectParametersModal
        isOpen={createMode === 'manual' || createMode === 'form'}
        onOpenChange={open => { if (!open) { setCreateMode('closed'); setAgentDraft(null); } }}
        draft={createMode === 'form' ? agentDraft : null}
        onSave={(newProj) => {
          const fromAgent = createMode === 'form' && agentDraft;
          const project = fromAgent
            ? { ...newProj, seedPipeline: agentDraft.seedPipeline, candidatesCount: agentDraft.seedPipeline.length }
            : newProj;
          if (fromAgent) {
            const targets = matchCompaniesToProject(project, 8).map(company => ({ ...company, source: 'agent' as const }));
            if (targets.length > 0) saveProjectTargetCompanies(project.id, targets);
          }
          if (onAddProject) onAddProject(project);
          setAgentDraft(null);
        }}
      />

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-(--text-strong)">Projects</h1>
          <p className="text-xs text-slate-500 mt-1">Executive search mandates, pipelines, and ownership</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="phx-input-icon">
            <Search aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search projects"
              aria-label="Search projects"
              className="phx-search"
              style={{ width: 240, paddingLeft: 'calc(var(--spacing-xl) + 16px + var(--spacing-lg))' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            )}
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setFiltersOpen(open => !open)}
              className="phx-btn"
              data-variant="secondary"
              data-size="sm"
            >
              <Filter className="w-4 h-4" aria-hidden="true" /> Filters
            </button>
            {filtersOpen && (
              <div className="absolute right-0 top-12 z-20 w-56 rounded-xl border border-slate-200 bg-white shadow-md p-3">
                <label className="text-xs font-semibold text-slate-500 block mb-1">Assigned to</label>
                <select
                  value={recruiterFilter}
                  onChange={(e) => setRecruiterFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm text-slate-700"
                >
                  <option value="all">Anyone</option>
                  {recruiters.map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="w-px h-6 bg-slate-300 mx-1" />
          <button
            type="button"
            onClick={() => setCreateMode('choose')}
            className="phx-btn"
            data-variant="primary"
          >
            <Plus className="w-4 h-4" aria-hidden="true" /> Create New Project
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen(open => !open)}
              className="p-2 text-slate-500 hover:text-slate-700 ml-1 hover:bg-slate-100 rounded-full transition-colors"
              aria-label="More project actions"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-11 z-20 w-56 rounded-xl border border-slate-200 bg-white shadow-md py-1">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setShowIntakeModal(true);
                  }}
                  className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
                >
                  <CalendarPlus className="w-4 h-4 text-slate-400" />
                  Schedule intake meeting
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col flex-1 min-h-0">
        <div role="tablist" aria-label="Project views" className="phx-folder-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => { setActiveTab(tab.id); setSelectedIds([]); }}
            >
              {tab.label}<span className="phx-tab-count">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="phx-table-frame">

        {selectedIds.length > 0 && (
          <div className="bg-(--bg-brand-secondary-subtle) border-b border-(--border-light) px-4 py-2.5 flex items-center justify-between">
            <span className="text-sm font-semibold text-(--text-strong)">
              {selectedIds.length} project{selectedIds.length > 1 ? 's' : ''} selected
            </span>
            <button type="button" onClick={() => setSelectedIds([])} className="phx-btn" data-variant="tertiary" data-size="sm">
              Deselect all
            </button>
          </div>
        )}

        <div className="flex-1 min-h-0 relative">
          <div className="absolute inset-0 overflow-auto">
            <table className="w-full text-left whitespace-nowrap">
              <thead className="sticky top-0 z-10">
                <tr>
                  <th className="w-12 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={el => { if (el) el.indeterminate = isSomeSelected; }}
                      onChange={() => setSelectedIds(isAllSelected ? [] : displayed.map(project => project.id))}
                      aria-label="Select all projects"
                      className="w-4 h-4 cursor-pointer accent-(--color-secondary-200)"
                    />
                  </th>
                  <th>Project</th>
                  <th>Project id</th>
                  <th>Status</th>
                  <th>Leads</th>
                  <th>Assigned To</th>
                  <th>Target Date</th>
                </tr>
              </thead>
              <tbody>
                {displayed.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-(--text-default)">
                      No projects match the selected filters or search query.
                    </td>
                  </tr>
                ) : displayed.map(project => {
                  const isSelected = selectedIds.includes(project.id);
                  return (
                    <tr
                      key={project.id}
                      onClick={() => onSelectProject(project)}
                      className={cn(
                        "cursor-pointer",
                        isSelected && "bg-(--bg-brand-secondary-subtle)"
                      )}
                    >
                      <td className="w-12 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => setSelectedIds(prev => prev.includes(project.id) ? prev.filter(id => id !== project.id) : [...prev, project.id])}
                          aria-label={`Select ${project.title}`}
                          className="w-4 h-4 cursor-pointer accent-(--color-secondary-200)"
                        />
                      </td>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="min-w-0">
                            <span className="font-semibold text-(--text-brand-secondary-default)">{project.title}</span>
                            <div className="text-sm text-(--text-default) truncate">{project.stage || project.type}</div>
                          </div>
                        </div>
                      </td>
                      <td>{projectCode(project.id)}</td>
                      <td>
                        <span className="phx-tag" data-tone={isProjectOpen(project.status) ? "highlighted" : isProjectLive(project.status) ? "classification" : "informational"}>
                          {projectStatusLabel(project.status)}
                        </span>
                      </td>
                      <td>
                        {project.candidatesCount ?? 0}
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-(--icon-default) shrink-0" aria-hidden="true" />
                          <span>{project.leadRecruiter}</span>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-(--icon-default) shrink-0" aria-hidden="true" />
                          {endDate(project)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="phx-table-footer">
          <span>Showing {displayed.length === 0 ? 0 : 1} - {displayed.length} of {displayed.length}</span>
          <span className="phx-page" aria-label="Page 1">1</span>
          <span aria-hidden="true" className="w-24" />
        </div>
        </div>
      </div>

      {showIntakeModal && <IntakeMeetingModal onClose={() => setShowIntakeModal(false)} />}
    </div>
  );
}
