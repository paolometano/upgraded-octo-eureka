import React, { useState } from 'react';
import { ArrowLeft, CalendarPlus, ListPlus, RefreshCw, Trash2 } from 'lucide-react';
import {
  OurlyChatHeartIcon,
  OurlyHeartIcon,
  OurlyLoveNoteIcon,
  OurlySendIcon,
  OurlySparklesIcon,
} from '../components/OurlyIcons';
import { ourlyRepository } from '../data/ourlyRepository';
import { useOurly } from '../context/OurlyContext';
import { useOurlyAi } from '../context/OurlyAiContext';
import {
  type CoupleSpace,
  type PlanCategory,
  computeDaysTogether,
  haversineKm,
  locationForUid,
  myNameInSpace,
  partnerNameInSpace,
  partnerUidFor,
  todayIsoDate,
} from '../models/ourlyModels';
import {
  EditorialCard,
  ErrorBanner,
  OurlyEmptyState,
  SegmentedSwitch,
} from '../components/OurlyWidgets';

type AiTab = 'dateIdeas' | 'dailySpark' | 'askAi';

const VIBES = [
  'Cozy Night In',
  'Long Distance Call',
  'Weekend Adventure',
  'Coffee & Stroll',
  'Low-Budget Creative',
  'Milestone Celebration',
];

const SPARK_TYPES = ['Deep Question', 'Love Note', 'Cheer Up', 'Milestone Toast'];

function mapAiCategory(aiCat: string): PlanCategory {
  switch (aiCat.toLowerCase()) {
    case 'trip':
      return 'trip';
    case 'reminder':
      return 'errand';
    case 'milestone':
      return 'milestone';
    default:
      return 'date';
  }
}

export const OurlyAiCompanionScreen: React.FC<{
  space: CoupleSpace;
  myUid: string;
  onBack: () => void;
}> = ({ space, myUid, onBack }) => {
  const { showSnackbar } = useOurly();
  const {
    state: aiState,
    generateDateIdeas,
    generateSpark,
    sendCompanionPrompt,
    clearCompanionChat,
  } = useOurlyAi();

  const [tab, setTab] = useState<AiTab>('dateIdeas');
  const [selectedVibe, setSelectedVibe] = useState(VIBES[0]);
  const [selectedSpark, setSelectedSpark] = useState(SPARK_TYPES[0]);
  const [chatInput, setChatInput] = useState('');

  const days = computeDaysTogether(space.relationshipStartDate);
  const partnerUid = partnerUidFor(space, myUid);
  const myMood = space.memberMoods[myUid] ?? '';
  const partnerMood = partnerUid ? (space.memberMoods[partnerUid] ?? '') : '';
  const myLoc = locationForUid(space, myUid);
  const partnerLoc = locationForUid(space, partnerUid);
  const distanceKm = myLoc && partnerLoc ? haversineKm(myLoc, partnerLoc) : null;

  const coupleContext = [
    `Partners: ${myNameInSpace(space, myUid)} & ${partnerNameInSpace(space, myUid)}`,
    ...(days.totalDays > 0 ? [`Together for ${days.totalDays} days`] : []),
    ...(myMood ? [`${myNameInSpace(space, myUid)} feels ${myMood}`] : []),
    ...(partnerMood ? [`${partnerNameInSpace(space, myUid)} feels ${partnerMood}`] : []),
    ...(distanceKm !== null ? [`Distance apart: ${distanceKm.toFixed(1)} km`] : []),
  ].join('. ');

  const handleGenerateDateIdeas = () => {
    void generateDateIdeas({
      vibe: selectedVibe,
      myName: myNameInSpace(space, myUid),
      partnerName: partnerNameInSpace(space, myUid),
      daysTogether: days.totalDays,
      distanceKm,
      myMood,
      partnerMood,
    });
  };

  const handleGenerateSpark = () => {
    void generateSpark({
      sparkType: selectedSpark,
      myName: myNameInSpace(space, myUid),
      partnerName: partnerNameInSpace(space, myUid),
      daysTogether: days.totalDays,
      partnerMood,
    });
  };

  const handleSendChat = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = chatInput.trim();
    if (!clean || aiState.chatLoading) return;
    setChatInput('');
    void sendCompanionPrompt({
      userText: clean,
      coupleContext,
    });
  };

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-scaffold)' }}>
      <header className="h-14 px-2 flex items-center justify-between shrink-0 max-w-[720px] w-full mx-auto">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="p-2.5 rounded-full cursor-pointer hover:opacity-80"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 className="font-editorial text-[22px] font-semibold">Ourly AI Companion</h1>
        </div>
        {tab === 'askAi' && aiState.chatMessages.length > 0 && (
          <button
            type="button"
            title="Clear conversation"
            onClick={clearCompanionChat}
            className="p-2.5 rounded-full cursor-pointer hover:opacity-80"
            style={{ color: 'var(--on-surface-variant)' }}
          >
            <Trash2 size={19} />
          </button>
        )}
      </header>

      <div className="max-w-[720px] w-full mx-auto px-4 pb-3 shrink-0">
        <SegmentedSwitch<AiTab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'dateIdeas', label: 'Date Ideas', icon: <OurlySparklesIcon size={16} /> },
            { value: 'dailySpark', label: 'Daily Spark', icon: <OurlyHeartIcon size={16} /> },
            { value: 'askAi', label: 'Ask AI', icon: <OurlyChatHeartIcon size={16} active={tab === 'askAi'} /> },
          ]}
        />
      </div>

      {/* Date Ideas Tab */}
      {tab === 'dateIdeas' && (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[720px] mx-auto px-4 pt-1 pb-8 flex flex-col gap-4">
            <EditorialCard>
              <div className="text-[16px] font-semibold">Pick a vibe for two</div>
              <div className="flex flex-wrap gap-2 mt-2.5">
                {VIBES.map((vibe) => (
                  <button
                    key={vibe}
                    type="button"
                    onClick={() => setSelectedVibe(vibe)}
                    className="px-3.5 py-1.5 rounded-[16px] text-[13px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor:
                        selectedVibe === vibe
                          ? 'var(--primary-container)'
                          : 'var(--surface-container-low)',
                      color:
                        selectedVibe === vibe ? 'var(--on-primary-container)' : 'var(--on-surface)',
                      border: `1px solid ${selectedVibe === vibe ? 'var(--primary)' : 'var(--outline)'}`,
                    }}
                  >
                    {vibe}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={aiState.dateIdeasLoading}
                onClick={handleGenerateDateIdeas}
                className="mt-4 w-full h-[50px] rounded-[20px] inline-flex items-center justify-center gap-2 font-semibold text-[15px] cursor-pointer disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--on-primary)',
                }}
              >
                {aiState.dateIdeasLoading ? (
                  <RefreshCw size={18} className="animate-spin" />
                ) : (
                  <OurlySparklesIcon size={18} />
                )}
                <span>
                  {aiState.dateIdeasLoading ? 'Dreaming up ideas...' : 'Generate 3 Tailored Ideas'}
                </span>
              </button>
            </EditorialCard>

            {aiState.dateIdeasError && (
              <ErrorBanner message={aiState.dateIdeasError} onRetry={handleGenerateDateIdeas} />
            )}

            {aiState.dateIdeas.map((idea, idx) => (
              <EditorialCard key={`${idea.title}-${idx}`}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-editorial text-[20px] font-semibold flex-1">{idea.title}</h3>
                  <span
                    className="px-3 py-1 rounded-[14px] text-[12px] font-semibold shrink-0"
                    style={{
                      backgroundColor: 'var(--surface-container-high)',
                      border: '1px solid var(--outline)',
                    }}
                  >
                    {idea.category}
                  </span>
                </div>
                <p className="text-[14px] mt-1.5 leading-relaxed">{idea.description}</p>
                <div className="text-[11px] mt-2" style={{ color: 'var(--on-surface-variant)' }}>
                  {idea.suggestedTime} · {idea.locationHint}
                </div>
                <div className="flex flex-wrap gap-2 mt-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      ourlyRepository.addPlan({
                        spaceId: space.id,
                        title: idea.title,
                        description: idea.description,
                        scheduledDate: todayIsoDate(),
                        scheduledTime: idea.suggestedTime,
                        location: idea.locationHint,
                        category: mapAiCategory(idea.category),
                      });
                      showSnackbar('Saved to Shared Plans!');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[16px] text-[13px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--primary-container)',
                      color: 'var(--on-primary-container)',
                    }}
                  >
                    <CalendarPlus size={16} />
                    <span>Save Plan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      ourlyRepository.addActivity({
                        spaceId: space.id,
                        title: idea.title,
                        category: 'cozy',
                      });
                      showSnackbar('Added to Couple Activities!');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[16px] text-[13px] font-semibold cursor-pointer"
                    style={{ border: '1px solid var(--outline)' }}
                  >
                    <ListPlus size={16} />
                    <span>Add Activity</span>
                  </button>
                </div>
              </EditorialCard>
            ))}
          </div>
        </div>
      )}

      {/* Daily Spark Tab */}
      {tab === 'dailySpark' && (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[720px] mx-auto px-4 pt-1 pb-8 flex flex-col gap-4">
            <EditorialCard>
              <div className="text-[16px] font-semibold">What would you like to write?</div>
              <div className="flex flex-wrap gap-2 mt-2.5">
                {SPARK_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSelectedSpark(type)}
                    className="px-3.5 py-1.5 rounded-[16px] text-[13px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor:
                        selectedSpark === type
                          ? 'var(--primary-container)'
                          : 'var(--surface-container-low)',
                      color:
                        selectedSpark === type
                          ? 'var(--on-primary-container)'
                          : 'var(--on-surface)',
                      border: `1px solid ${selectedSpark === type ? 'var(--primary)' : 'var(--outline)'}`,
                    }}
                  >
                    {type}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={aiState.sparkLoading || aiState.sparkStreaming}
                onClick={handleGenerateSpark}
                className="mt-4 w-full h-[50px] rounded-[20px] inline-flex items-center justify-center gap-2 font-semibold text-[15px] cursor-pointer disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--on-primary)',
                }}
              >
                <OurlySparklesIcon size={18} />
                <span>Craft {selectedSpark}</span>
              </button>
            </EditorialCard>

            {aiState.sparkError && (
              <ErrorBanner message={aiState.sparkError} onRetry={handleGenerateSpark} />
            )}

            {aiState.sparkLoading && (
              <div className="py-8 flex justify-center">
                <RefreshCw size={24} className="animate-spin" style={{ color: 'var(--primary)' }} />
              </div>
            )}

            {aiState.sparkText && (
              <EditorialCard bgColor="color-mix(in srgb, var(--primary-container) 35%, transparent)">
                <p className="text-[15px] leading-relaxed whitespace-pre-wrap">
                  {aiState.sparkText}
                </p>
                {!aiState.sparkStreaming && (
                  <div className="grid grid-cols-2 gap-2.5 mt-4">
                    <button
                      type="button"
                      onClick={() => {
                        ourlyRepository.sendMessage({
                          spaceId: space.id,
                          text: aiState.sparkText,
                        });
                        showSnackbar('Sent to your private chat!');
                      }}
                      className="h-11 rounded-[18px] inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--primary)',
                        color: 'var(--on-primary)',
                      }}
                    >
                      <OurlySendIcon size={16} />
                      <span>Send to Chat</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        ourlyRepository.saveNote({
                          spaceId: space.id,
                          title: selectedSpark,
                          content: aiState.sparkText,
                          tint: 'blush',
                        });
                        showSnackbar('Saved to Shared Notes!');
                      }}
                      className="h-11 rounded-[18px] inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold cursor-pointer"
                      style={{ border: '1px solid var(--outline)' }}
                    >
                      <OurlyLoveNoteIcon size={16} />
                      <span>Save Note</span>
                    </button>
                  </div>
                )}
              </EditorialCard>
            )}
          </div>
        </div>
      )}

      {/* Ask AI Multi-Turn Tab */}
      {tab === 'askAi' && (
        <div className="flex-1 flex flex-col min-h-0 max-w-[720px] w-full mx-auto">
          <div className="flex-1 overflow-y-auto px-4 py-2">
            {aiState.chatMessages.length === 0 && !aiState.chatStreamingText ? (
              <div className="h-full flex items-center justify-center">
                <OurlyEmptyState
                  icon={<OurlySparklesIcon size={32} />}
                  title="Ask your relationship companion"
                  subtitle="Brainstorm anniversary surprises, long-distance rituals, or thoughtful replies."
                />
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 pb-4">
                {aiState.chatMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className="max-w-[360px] p-3.5 rounded-[20px]"
                      style={{
                        backgroundColor: m.isUser ? 'var(--primary)' : 'var(--surface)',
                        color: m.isUser ? 'var(--on-primary)' : 'var(--on-surface)',
                        border: m.isUser
                          ? 'none'
                          : '1px solid color-mix(in srgb, var(--outline) 70%, transparent)',
                      }}
                    >
                      <p className="text-[14px] leading-relaxed whitespace-pre-wrap">{m.text}</p>
                      {!m.isUser && (
                        <button
                          type="button"
                          onClick={() => {
                            ourlyRepository.sendMessage({
                              spaceId: space.id,
                              text: m.text,
                            });
                            showSnackbar('Shared to Chat!');
                          }}
                          className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer hover:opacity-80"
                          style={{ color: 'var(--primary)' }}
                        >
                          <OurlySendIcon size={14} />
                          <span>Share to Chat</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {aiState.chatStreamingText && (
                  <div className="flex justify-start">
                    <div
                      className="max-w-[360px] p-3.5 rounded-[20px]"
                      style={{
                        backgroundColor: 'var(--surface)',
                        border: '1px solid var(--primary)',
                      }}
                    >
                      <p className="text-[14px] leading-relaxed whitespace-pre-wrap">
                        {aiState.chatStreamingText}
                      </p>
                    </div>
                  </div>
                )}

                {aiState.chatError && <ErrorBanner message={aiState.chatError} />}
              </div>
            )}
          </div>

          <form onSubmit={handleSendChat} className="px-3 py-3 flex items-center gap-2 shrink-0">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask for date ideas, gifts, or words..."
              className="ourly-input flex-1 !py-2.5"
            />
            <button
              type="submit"
              disabled={aiState.chatLoading || !chatInput.trim()}
              aria-label="Send prompt"
              className="w-12 h-12 rounded-full shrink-0 flex items-center justify-center cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--primary)',
                color: 'var(--on-primary)',
              }}
            >
              {aiState.chatLoading ? (
                <RefreshCw size={18} className="animate-spin" />
              ) : (
                <OurlySendIcon size={18} />
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
