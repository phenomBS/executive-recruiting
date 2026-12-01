import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  Handshake, 
  Sparkles, 
  Users, 
  FileCheck2, 
  ShieldCheck, 
  Eye, 
  Send, 
  Layers, 
  ArrowRight, 
  ExternalLink,
  ChevronRight,
  Clock,
  CheckCircle2,
  Lock,
  Building2,
  Video,
  Calculator,
  FileText
} from 'lucide-react';
import { 
  DealRoom, 
  dealRoomTemplates, 
  initialDealRooms,
  DealRoomTemplate
} from '../../data/dealRoomsData';
import { DealRoomDetailView } from './DealRoomDetailView';
import { CreateDealRoomModal } from './CreateDealRoomModal';
import { cn } from '../../lib/utils';
import { useRouter } from '../../context/RouterContext';

interface DealRoomsDashboardProps {
  initialDealRoomId?: string | null;
  onNavigateCandidate?: (candidateId: string) => void;
}

export function DealRoomsDashboard({
  initialDealRoomId,
  onNavigateCandidate
}: DealRoomsDashboardProps) {
  const router = useRouter();
  const [dealRooms, setDealRooms] = useState<DealRoom[]>(initialDealRooms);
  const selectedDealRoomId = router.dealRoomId || initialDealRoomId || null;
  const setSelectedDealRoomId = (id: string | null) => {
    router.setDealRoomId(id);
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [showTemplatesPreview, setShowTemplatesPreview] = useState(false);

  // Selected Deal Room object
  const selectedRoom = dealRooms.find(r => r.id === selectedDealRoomId);

  // Filtered rooms
  const filteredRooms = dealRooms.filter(r => {
    const matchesSearch = 
      r.candidateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.targetRole.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.candidateCurrentCompany.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.leadRecruiter.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || r.status.toLowerCase().includes(statusFilter.toLowerCase());

    return matchesSearch && matchesStatus;
  });

  // Global KPIs
  const totalRooms = dealRooms.length;
  const liveRoomsCount = dealRooms.filter(r => r.status === 'Live / Sent' || r.status === 'In Review').length;
  const ndaSignedCount = dealRooms.filter(r => r.status === 'NDA Signed' || r.deliveryConfig?.ndaSignedAt).length;
  const offerStageCount = dealRooms.filter(r => r.status === 'Offer Stage' || r.status === 'Offer Accepted').length;

  const handleCreateRoom = (newRoom: DealRoom) => {
    setDealRooms([newRoom, ...dealRooms]);
    setSelectedDealRoomId(newRoom.id);
  };

  const handleUpdateRoom = (updated: DealRoom) => {
    setDealRooms(dealRooms.map(r => r.id === updated.id ? updated : r));
  };

  // If a room is selected, show detail view
  if (selectedRoom) {
    return (
      <DealRoomDetailView 
        dealRoom={selectedRoom}
        onBack={() => setSelectedDealRoomId(null)}
        onUpdateDealRoom={handleUpdateRoom}
      />
    );
  }

  const statusTone = (status: DealRoom['status']) =>
    status === 'Draft' ? 'coming-soon' : status === 'Live / Sent' || status === 'In Review' ? 'classification' : 'highlighted';

  const kpis = [
    { label: 'Total opportunity rooms', value: totalRooms, unit: 'executives', Icon: Handshake },
    { label: 'Active and in flight', value: liveRoomsCount, unit: 'dispatched', Icon: Send },
    { label: 'Bilateral NDAs signed', value: ndaSignedCount, unit: 'gated vaults', Icon: ShieldCheck },
    { label: 'Offer closing stage', value: offerStageCount, unit: 'closing slates', Icon: FileCheck2 },
  ];

  return (
    <div className="min-h-full bg-(--bg-default) pb-16">
      {/* Create Modal */}
      <CreateDealRoomModal 
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateDealRoom={handleCreateRoom}
      />

      <div className="p-8 space-y-6">
        
        {/* Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="m-0! text-2xl! leading-8! font-bold text-(--text-strong)">
                Opportunity Rooms
              </h1>
              <span className="phx-tag" data-tone="classification">
                Executive candidate experience
              </span>
            </div>
            <p className="text-sm text-(--text-default) m-0! mt-1!">
              Centralized, branded digital opportunity rooms for executive candidates from first touch all the way to board offer closing.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setShowTemplatesPreview(!showTemplatesPreview)}
              className="phx-btn"
              data-variant="secondary"
              aria-expanded={showTemplatesPreview}
            >
              <Layers className="w-4 h-4" aria-hidden="true" />
              {showTemplatesPreview ? 'Hide templates' : 'Browse templates'}
            </button>

            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="phx-btn"
              data-variant="primary"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Create opportunity room
            </button>
          </div>
        </div>

        {/* Global Executive Deal Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map(({ label, value, unit, Icon }) => (
            <div key={label} className="rounded-2xl border border-(--border-light) bg-(--bg-default) p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-(--bg-neutral-soft) text-(--text-strong) flex items-center justify-center shrink-0">
                <Icon className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <span className="text-sm font-semibold text-(--text-default) block">{label}</span>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-2xl font-bold text-(--text-strong)">{value}</span>
                  <span className="text-sm text-(--text-subtle)">{unit}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Collapsible Templates Explorer */}
        {showTemplatesPreview && (
          <div className="p-5 rounded-2xl bg-(--bg-default) border border-(--border-light) space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="m-0! text-base! leading-6! font-bold text-(--text-strong) flex items-center gap-2">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  Pre-packaged branded opportunity room templates
                </h2>
                <p className="text-sm text-(--text-default) m-0! mt-1!">
                  Executive recruiters never start from scratch. Templates include pre-loaded CEO welcome videos, strategic decks, and equity calculators.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="phx-btn shrink-0"
                data-variant="secondary"
                data-size="sm"
              >
                <Plus className="w-4 h-4" aria-hidden="true" /> Create with template
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {dealRoomTemplates.map((tpl) => (
                <div key={tpl.id} className="p-4 rounded-xl border border-(--border-light) bg-(--bg-default) flex flex-col justify-between">
                  <div>
                    <span className="phx-tag" data-tone="classification">{tpl.category}</span>
                    <h3 className="m-0! mt-2! text-base! leading-6! font-bold text-(--text-strong)">{tpl.name}</h3>
                    <p className="text-sm text-(--text-default) m-0! mt-1!">{tpl.tagline}</p>
                  </div>
                  <div className="mt-3 pt-3 border-t border-(--border-light) flex items-center justify-between text-sm text-(--text-default)">
                    <span>{tpl.stageNames.length} stages</span>
                    <span className="font-semibold text-(--text-strong)">{tpl.widgetCount} widgets</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search & Status Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="phx-input-icon w-full lg:max-w-md">
            <Search aria-hidden="true" />
            <input
              type="search"
              aria-label="Search opportunity rooms"
              placeholder="Search by candidate, role, company, or recruiter"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
              style={{ paddingLeft: 'calc(var(--spacing-xl) + 16px + var(--spacing-lg))' }}
            />
          </div>

          <div role="group" aria-label="Filter by status" className="flex items-center gap-1 overflow-x-auto">
            {['all', 'draft', 'live / sent', 'nda signed', 'offer stage'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className="phx-btn whitespace-nowrap"
                data-variant={statusFilter === status ? 'secondary' : 'tertiary'}
                aria-pressed={statusFilter === status}
              >
                {({ all: 'All', draft: 'Draft', 'live / sent': 'Live / Sent', 'nda signed': 'NDA signed', 'offer stage': 'Offer stage' } as Record<string, string>)[status]}
              </button>
            ))}
          </div>
        </div>

        {/* Deal Rooms List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRooms.map((room) => {
            const completedStagesCount = room.stages.filter(s => s.status === 'completed').length;
            const currentStageObj = room.stages.find(s => s.id === room.currentStageId) || room.stages[0];

            return (
              <div 
                key={room.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedDealRoomId(room.id)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedDealRoomId(room.id); } }}
                className="bg-(--bg-default) rounded-2xl border border-(--border-light) hover:border-(--color-secondary-200) transition-colors flex flex-col justify-between overflow-hidden cursor-pointer group"
              >
                {/* Top Card Section */}
                <div className="p-5 space-y-4">
                  {/* Status & Template header */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="phx-tag" data-tone={statusTone(room.status)}>
                      {room.status}
                    </span>

                    <span className="text-sm text-(--text-subtle) truncate max-w-40">
                      {room.templateName.split(' ')[0]} template
                    </span>
                  </div>

                  {/* Candidate Identity */}
                  <div className="flex items-start gap-3.5">
                    <div className="relative shrink-0">
                      <img 
                        src={room.candidateAvatarUrl} 
                        alt=""
                        className="w-12 h-12 rounded-xl object-cover border border-(--border-light)" 
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="m-0! text-base! leading-6! font-bold text-(--text-strong) truncate">
                        {room.candidateName}
                      </h3>
                      <p className="m-0! text-sm font-semibold text-(--text-strong) truncate">
                        {room.targetRole}
                      </p>
                      <p className="m-0! text-sm text-(--text-default) truncate">
                        Current: {room.candidateCurrentRole} · {room.candidateCurrentCompany}
                      </p>
                    </div>
                  </div>

                  {/* Stage Progress Bar */}
                  <div className="p-3 rounded-xl bg-(--bg-neutral-soft) space-y-2">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-(--text-strong) truncate">
                        {currentStageObj?.name || 'Active stage'}
                      </span>
                      <span className="text-sm text-(--text-default) shrink-0">
                        {completedStagesCount}/{room.stages.length} milestones
                      </span>
                    </div>

                    <div
                      className="w-full h-1.5 rounded-full overflow-hidden flex gap-0.5"
                      role="progressbar"
                      aria-label="Milestones completed"
                      aria-valuemin={0}
                      aria-valuemax={room.stages.length}
                      aria-valuenow={completedStagesCount}
                    >
                      {room.stages.map((stg) => (
                        <div 
                          key={stg.id}
                          className={cn(
                            "h-full flex-1",
                            stg.status === 'completed' ? "bg-(--color-primary-400)" :
                            stg.id === room.currentStageId ? "bg-(--color-secondary-200)" :
                            "bg-(--border-default)"
                          )}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Tagged Stakeholders mini-avatars */}
                  <div className="flex items-center justify-between text-sm text-(--text-default)">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-(--icon-default)" aria-hidden="true" />
                      <span>{room.stakeholders.length} tagged sponsors</span>
                    </div>
                    <div className="flex items-center -space-x-1.5">
                      {room.stakeholders.slice(0, 4).map((s) => (
                        <img 
                          key={s.id}
                          src={s.avatarUrl} 
                          alt={s.name}
                          title={`${s.name} (${s.stakeholderType})`}
                          className="w-6 h-6 rounded-full object-cover ring-2 ring-white"
                        />
                      ))}
                      {room.stakeholders.length > 4 && (
                        <span className="w-6 h-6 rounded-full bg-(--bg-neutral-soft) text-(--text-strong) text-xs font-semibold flex items-center justify-center ring-2 ring-white">
                          +{room.stakeholders.length - 4}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer Bar */}
                <div className="px-5 py-3 border-t border-(--border-light) flex items-center justify-between text-sm text-(--text-default)">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Eye className="w-4 h-4 text-(--icon-default)" aria-hidden="true" />
                      {room.deliveryConfig.viewsCount} views
                    </span>
                    <span>{room.attachments.length} files</span>
                  </div>

                  <span className="font-semibold text-(--text-strong) flex items-center gap-1 group-hover:underline">
                    Enter room <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Empty state */}
        {filteredRooms.length === 0 && (
          <div className="p-12 text-center rounded-2xl border border-(--border-light) space-y-3">
            <Handshake className="w-10 h-10 mx-auto text-(--icon-subtle)" aria-hidden="true" />
            <h3 className="m-0! text-base! leading-6! font-bold text-(--text-strong)">No opportunity rooms found</h3>
            <p className="text-sm text-(--text-default) max-w-sm mx-auto m-0!">
              No executive opportunity rooms match your search. Create a new branded opportunity room for an executive candidate.
            </p>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="phx-btn"
              data-variant="primary"
            >
              <Plus className="w-4 h-4" aria-hidden="true" /> Create opportunity room
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
