import React, { useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { OurlyGpsIcon, OurlyMilestoneCakeIcon } from '../components/OurlyIcons';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import {
  type AnniversaryRecurrence,
  type CoupleSpace,
  computeDaysTogether,
  haversineKm,
  locationForUid,
  nextOccurrenceDays,
  partnerAvatarInSpace,
  partnerNameInSpace,
  partnerUidFor,
  todayIsoDate,
} from '../models/ourlyModels';
import {
  BottomSheetModal,
  EditorialCard,
  OurlyEmptyState,
  PartnerAvatar,
} from '../components/OurlyWidgets';

const RECURRENCES: AnniversaryRecurrence[] = ['yearly', 'monthly', 'once'];

export const AnniversariesScreen: React.FC<{
  space: CoupleSpace;
  onBack: () => void;
}> = ({ space, onBack }) => {
  const { anniversaries, showSnackbar } = useOurly();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [dateIso, setDateIso] = useState(todayIsoDate());
  const [recurrence, setRecurrence] = useState<AnniversaryRecurrence>('yearly');
  const [note, setNote] = useState('');

  const days = computeDaysTogether(space.relationshipStartDate);

  const openAdd = () => {
    setTitle('');
    setDateIso(todayIsoDate());
    setRecurrence('yearly');
    setNote('');
    setSheetOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      ourlyRepository.addAnniversary({
        spaceId: space.id,
        title,
        dateIso,
        recurrence,
        note,
      });
      setSheetOpen(false);
    } catch (err) {
      showSnackbar(`Could not add milestone: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="h-full flex flex-col relative" style={{ backgroundColor: 'var(--bg-scaffold)' }}>
      <header className="h-14 px-2 flex items-center gap-2 shrink-0 max-w-[680px] w-full mx-auto">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="p-2.5 rounded-full cursor-pointer hover:opacity-80"
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="font-editorial text-[22px] font-semibold">Milestones & Countdowns</h1>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[680px] mx-auto px-4 pt-2 pb-24 flex flex-col gap-4">
          <EditorialCard
            bgColor="color-mix(in srgb, var(--primary-container) 55%, transparent)"
            className="text-center"
          >
            <div
              className="font-editorial text-[40px] font-bold leading-tight"
              style={{ color: 'var(--primary)' }}
            >
              {days.totalDays} days
            </div>
            <div className="text-[14px] mt-1">
              {days.subtitle} · Since {space.relationshipStartDate}
            </div>
          </EditorialCard>

          {anniversaries.length === 0 ? (
            <OurlyEmptyState
              icon={<OurlyMilestoneCakeIcon size={32} />}
              title="No milestones yet"
              subtitle="Add anniversaries, monthsaries, birthdays, or your next reunion date."
              actionLabel="Add Milestone"
              onAction={openAdd}
            />
          ) : (
            <div className="flex flex-col gap-3">
              {anniversaries.map((item) => {
                const countdown = nextOccurrenceDays(item.dateIso, item.recurrence);
                return (
                  <EditorialCard key={item.id}>
                    <div className="flex items-center gap-3.5">
                      <div
                        className="w-16 py-2.5 rounded-[16px] text-center shrink-0 font-semibold text-[16px]"
                        style={{
                          backgroundColor: 'var(--secondary-container)',
                          color: 'var(--on-secondary-container)',
                        }}
                      >
                        {countdown === null
                          ? 'Past'
                          : countdown === 0
                            ? 'Today'
                            : `${countdown}d`}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[16px] font-semibold truncate">{item.title}</div>
                        <div className="text-[12px]" style={{ color: 'var(--on-surface-variant)' }}>
                          {item.dateIso} · {item.recurrence}
                        </div>
                        {item.note && (
                          <div
                            className="text-[12px] mt-1"
                            style={{ color: 'var(--on-surface-variant)' }}
                          >
                            {item.note}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        title="Delete milestone"
                        onClick={() => ourlyRepository.deleteAnniversary(space.id, item.id)}
                        className="p-2 rounded-full cursor-pointer hover:opacity-75"
                        style={{ color: 'var(--on-surface-variant)' }}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </EditorialCard>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={openAdd}
        className="fixed sm:absolute right-4 bottom-5 inline-flex items-center gap-2 px-5 py-3.5 rounded-[20px] shadow-lg font-semibold text-[14px] cursor-pointer"
        style={{
          backgroundColor: 'var(--primary-container)',
          color: 'var(--on-primary-container)',
        }}
      >
        <Plus size={19} />
        <span>Add Milestone</span>
      </button>

      <BottomSheetModal
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="New Milestone"
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (e.g. First Coffee Date)"
            className="ourly-input"
            required
          />
          <input
            type="date"
            value={dateIso}
            onChange={(e) => setDateIso(e.target.value)}
            className="ourly-input"
            required
          />
          <div className="flex flex-wrap gap-2">
            {RECURRENCES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRecurrence(r)}
                className="px-3.5 py-1.5 rounded-[16px] text-[13px] font-semibold capitalize cursor-pointer"
                style={{
                  backgroundColor:
                    recurrence === r ? 'var(--primary-container)' : 'var(--surface-container-low)',
                  color:
                    recurrence === r ? 'var(--on-primary-container)' : 'var(--on-surface)',
                  border: `1px solid ${recurrence === r ? 'var(--primary)' : 'var(--outline)'}`,
                }}
              >
                {r}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (optional)"
            className="ourly-input"
          />
          <button
            type="submit"
            className="mt-2 w-full h-[50px] rounded-[20px] font-semibold text-[15px] cursor-pointer"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--on-primary)',
            }}
          >
            Save Milestone
          </button>
        </form>
      </BottomSheetModal>
    </div>
  );
};

export const SavedSpotsScreen: React.FC<{
  space: CoupleSpace;
  myUid: string;
  onBack: () => void;
}> = ({ space, myUid, onBack }) => {
  const { showSnackbar } = useOurly();
  const myLoc = locationForUid(space, myUid);
  const partnerUid = partnerUidFor(space, myUid);
  const partnerLoc = locationForUid(space, partnerUid);
  const distKm = myLoc && partnerLoc ? haversineKm(myLoc, partnerLoc) : null;

  const [label, setLabel] = useState(myLoc?.label ?? '');
  const [latStr, setLatStr] = useState(myLoc ? myLoc.lat.toFixed(5) : '');
  const [lngStr, setLngStr] = useState(myLoc ? myLoc.lng.toFixed(5) : '');
  const [busy, setBusy] = useState(false);

  const useCurrentGps = () => {
    if (!('geolocation' in navigator)) {
      showSnackbar('Geolocation is not supported in this browser.');
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatStr(pos.coords.latitude.toFixed(5));
        setLngStr(pos.coords.longitude.toFixed(5));
        if (!label.trim()) setLabel('My Spot');
        setBusy(false);
      },
      (err) => {
        showSnackbar(`Could not read GPS: ${err.message}`);
        setBusy(false);
      },
      { timeout: 10000 },
    );
  };

  const handleSaveSpot = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number.parseFloat(latStr.trim());
    const lng = Number.parseFloat(lngStr.trim());
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      showSnackbar('Please enter valid latitude and longitude.');
      return;
    }
    setBusy(true);
    try {
      ourlyRepository.updateHomeLocation({
        spaceId: space.id,
        targetUid: myUid,
        label,
        lat,
        lng,
      });
      showSnackbar('Saved your spot to the live map!');
      onBack();
    } catch (err) {
      showSnackbar(`Could not save spot: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-scaffold)' }}>
      <header className="h-14 px-2 flex items-center gap-2 shrink-0 max-w-[640px] w-full mx-auto">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="p-2.5 rounded-full cursor-pointer hover:opacity-80"
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="font-editorial text-[22px] font-semibold">Saved Spots & Distance</h1>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[640px] mx-auto px-4 py-4 flex flex-col gap-4">
          {distKm !== null && myLoc && partnerLoc && (
            <EditorialCard
              bgColor="color-mix(in srgb, var(--primary-container) 50%, transparent)"
              className="text-center"
            >
              <div className="font-editorial text-[26px] font-bold">
                {distKm.toFixed(1)} km apart
              </div>
              <div className="text-[12px] mt-1" style={{ color: 'var(--on-surface-variant)' }}>
                {myLoc.label} ↔ {partnerLoc.label}
              </div>
            </EditorialCard>
          )}

          <EditorialCard>
            <form onSubmit={handleSaveSpot} className="flex flex-col gap-3">
              <h2 className="font-editorial text-[20px] font-semibold">Update your spot</h2>
              <button
                type="button"
                disabled={busy}
                onClick={useCurrentGps}
                className="w-full h-12 rounded-[18px] inline-flex items-center justify-center gap-2 text-[14px] font-semibold cursor-pointer"
                style={{
                  border: '1px solid var(--outline)',
                  color: 'var(--primary)',
                }}
              >
                <OurlyGpsIcon size={18} locked />
                <span>Use Current GPS Coordinates</span>
              </button>

              <div>
                <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--on-surface-variant)' }}>
                  Spot label
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Bacolod, Home, Favorite Cafe"
                  className="ourly-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--on-surface-variant)' }}>
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={latStr}
                    onChange={(e) => setLatStr(e.target.value)}
                    placeholder="10.6765"
                    className="ourly-input"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1" style={{ color: 'var(--on-surface-variant)' }}>
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={lngStr}
                    onChange={(e) => setLngStr(e.target.value)}
                    placeholder="122.9509"
                    className="ourly-input"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="mt-2 w-full h-[50px] rounded-[20px] font-semibold text-[15px] cursor-pointer"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--on-primary)',
                }}
              >
                Save to Map
              </button>
            </form>
          </EditorialCard>

          {partnerLoc && (
            <EditorialCard>
              <div className="flex items-center gap-3.5">
                <PartnerAvatar
                  name={partnerNameInSpace(space, myUid)}
                  photoBase64={partnerAvatarInSpace(space, myUid)}
                />
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold truncate">
                    {partnerNameInSpace(space, myUid)} · {partnerLoc.label}
                  </div>
                  <div className="text-[12px]" style={{ color: 'var(--on-surface-variant)' }}>
                    {partnerLoc.lat.toFixed(4)}, {partnerLoc.lng.toFixed(4)}
                  </div>
                </div>
              </div>
            </EditorialCard>
          )}
        </div>
      </div>
    </div>
  );
};
