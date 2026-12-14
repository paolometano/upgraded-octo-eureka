import React, { useState } from 'react';
import { BookImage, CalendarCheck2, Camera, StickyNote } from 'lucide-react';
import type { CoupleSpace } from '../models/ourlyModels';
import { SegmentedSwitch } from '../components/OurlyWidgets';
import { PlansSection } from './PlansSection';
import { NotesSection } from './NotesSection';
import { MemoriesSection } from './MemoriesSection';

type SharedHubTab = 'plans' | 'notes' | 'memories';

interface SharedHubScreenProps {
  space: CoupleSpace;
  myUid: string;
  onOpenQuickSnap: () => void;
}

export const SharedHubScreen: React.FC<SharedHubScreenProps> = ({
  space,
  onOpenQuickSnap,
}) => {
  const [selectedTab, setSelectedTab] = useState<SharedHubTab>('plans');

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ backgroundColor: 'var(--bg-scaffold)' }}>
      <header className="h-14 px-4 flex items-center justify-between shrink-0 max-w-[720px] w-full mx-auto">
        <h1 className="font-editorial text-[22px] font-semibold">Shared</h1>
        {selectedTab === 'memories' && (
          <button
            type="button"
            onClick={onOpenQuickSnap}
            title="Quick Snap Memory"
            aria-label="Quick Snap Memory"
            className="p-2 rounded-full cursor-pointer hover:opacity-80"
          >
            <Camera size={22} />
          </button>
        )}
      </header>

      <div className="max-w-[720px] w-full mx-auto px-4 pb-3 shrink-0">
        <SegmentedSwitch
          value={selectedTab}
          onChange={setSelectedTab}
          options={[
            { value: 'plans', label: 'Plans', icon: <CalendarCheck2 size={16} /> },
            { value: 'notes', label: 'Notes', icon: <StickyNote size={16} /> },
            { value: 'memories', label: 'Memories', icon: <BookImage size={16} /> },
          ]}
        />
      </div>

      <div className="flex-1 min-h-0 max-w-[720px] w-full mx-auto relative">
        {selectedTab === 'plans' && <PlansSection space={space} />}
        {selectedTab === 'notes' && <NotesSection space={space} />}
        {selectedTab === 'memories' && (
          <MemoriesSection space={space} onOpenQuickSnap={onOpenQuickSnap} />
        )}
      </div>
    </div>
  );
};
