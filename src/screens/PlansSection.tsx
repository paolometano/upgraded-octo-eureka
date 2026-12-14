import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { OurlyPinSpotIcon, OurlyPlanCalendarIcon } from '../components/OurlyIcons';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import {
  type CoupleSpace,
  type PlanCategory,
  todayIsoDate,
} from '../models/ourlyModels';
import {
  BottomSheetModal,
  EditorialCard,
  OurlyEmptyState,
} from '../components/OurlyWidgets';

const CATEGORIES: Array<'all' | PlanCategory> = ['all', 'date', 'trip', 'errand', 'milestone'];
const EDIT_CATEGORIES: PlanCategory[] = ['date', 'trip', 'errand', 'milestone'];

export const PlansSection: React.FC<{ space: CoupleSpace }> = ({ space }) => {
  const { plans, showSnackbar } = useOurly();
  const [filter, setFilter] = useState<'all' | PlanCategory>('all');
  const [sheetOpen, setSheetOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledDate, setScheduledDate] = useState(todayIsoDate());
  const [scheduledTime, setScheduledTime] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<PlanCategory>('date');

  const openAddSheet = () => {
    setTitle('');
    setDescription('');
    setScheduledDate(todayIsoDate());
    setScheduledTime('');
    setLocation('');
    setCategory('date');
    setSheetOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      ourlyRepository.addPlan({
        spaceId: space.id,
        title,
        description,
        scheduledDate,
        scheduledTime,
        location,
        category,
      });
      setSheetOpen(false);
    } catch (err) {
      showSnackbar(`Could not save plan: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const filtered =
    filter === 'all' ? plans : plans.filter((p) => p.category === filter);

  return (
    <div className="h-full flex flex-col relative">
      {/* Filter chips */}
      <div className="px-4 pb-2 flex gap-2 overflow-x-auto shrink-0">
        {CATEGORIES.map((cat) => {
          const selected = filter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className="px-3.5 py-1.5 rounded-[16px] text-[13px] font-semibold capitalize shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor: selected ? 'var(--primary-container)' : 'var(--surface)',
                color: selected ? 'var(--on-primary-container)' : 'var(--on-surface-variant)',
                border: `1px solid ${selected ? 'var(--primary)' : 'var(--outline)'}`,
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Plans list */}
      <div className="flex-1 overflow-y-auto px-4 pt-1 pb-24">
        {filtered.length === 0 ? (
          <OurlyEmptyState
            icon={<OurlyPlanCalendarIcon size={32} />}
            title="No plans yet"
            subtitle="Add upcoming dates, weekend trips, or little errands to look forward to together."
            actionLabel="Create First Plan"
            onAction={openAddSheet}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((plan) => (
              <EditorialCard key={plan.id} className="!p-3.5">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={plan.completed}
                    onChange={() => ourlyRepository.togglePlanCompleted(space.id, plan.id)}
                    className="mt-1 w-5 h-5 accent-[var(--primary)] cursor-pointer shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div
                      className={`text-[16px] font-semibold ${
                        plan.completed ? 'line-through opacity-65' : ''
                      }`}
                    >
                      {plan.title}
                    </div>
                    {plan.description && (
                      <p
                        className="text-[12px] mt-1 leading-relaxed"
                        style={{ color: 'var(--on-surface-variant)' }}
                      >
                        {plan.description}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[12px] text-[11px] font-medium"
                        style={{
                          backgroundColor: 'var(--surface-container-high)',
                          color: 'var(--on-surface-variant)',
                        }}
                      >
                        <OurlyPlanCalendarIcon size={13} style={{ color: 'var(--primary)' }} />
                        {plan.scheduledTime
                          ? `${plan.scheduledDate} · ${plan.scheduledTime}`
                          : plan.scheduledDate}
                      </span>
                      {plan.location && (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[12px] text-[11px] font-medium"
                          style={{
                            backgroundColor: 'var(--surface-container-high)',
                            color: 'var(--on-surface-variant)',
                          }}
                        >
                          <OurlyPinSpotIcon size={13} style={{ color: 'var(--primary)' }} />
                          {plan.location}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => ourlyRepository.deletePlan(space.id, plan.id)}
                    title="Delete plan"
                    className="p-2 rounded-full cursor-pointer hover:opacity-75"
                    style={{ color: 'var(--on-surface-variant)' }}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </EditorialCard>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <button
        type="button"
        onClick={openAddSheet}
        className="absolute right-4 bottom-4 inline-flex items-center gap-2 px-5 py-3.5 rounded-[20px] shadow-lg font-semibold text-[14px] cursor-pointer transition-transform active:scale-95"
        style={{
          backgroundColor: 'var(--primary-container)',
          color: 'var(--on-primary-container)',
        }}
      >
        <Plus size={19} />
        <span>Add Plan</span>
      </button>

      {/* Add Plan Sheet */}
      <BottomSheetModal
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="New Shared Plan"
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="ourly-input"
            required
          />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Details"
            className="ourly-input"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="ourly-input"
            />
            <input
              type="text"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              placeholder="Time (e.g. 7:30 PM)"
              className="ourly-input"
            />
          </div>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location"
            className="ourly-input"
          />
          <div className="flex flex-wrap gap-2">
            {EDIT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className="px-3.5 py-1.5 rounded-[16px] text-[13px] font-semibold capitalize cursor-pointer"
                style={{
                  backgroundColor:
                    category === cat ? 'var(--primary-container)' : 'var(--surface-container-low)',
                  color:
                    category === cat ? 'var(--on-primary-container)' : 'var(--on-surface)',
                  border: `1px solid ${category === cat ? 'var(--primary)' : 'var(--outline)'}`,
                }}
              >
                {cat}
              </button>
            ))}
          </div>
          <button
            type="submit"
            className="mt-2 w-full h-[50px] rounded-[20px] font-semibold text-[15px] cursor-pointer"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--on-primary)',
            }}
          >
            Save Plan
          </button>
        </form>
      </BottomSheetModal>
    </div>
  );
};
