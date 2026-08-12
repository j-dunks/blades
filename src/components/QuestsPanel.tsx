import React from 'react';
import { Quest } from '../types';
import { Trophy, CheckCircle2, Circle, Award } from 'lucide-react';

interface QuestsPanelProps {
  quests: Quest[];
}

export const QuestsPanel: React.FC<QuestsPanelProps> = ({ quests }) => {
  const completedCount = quests.filter((q) => q.isCompleted).length;

  return (
    <div className="bg-[#fbfbfa] border-3 border-slate-900 rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0px_0px_#0f172a] flex flex-col gap-4">
      <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2.5">
        <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5 font-sans">
          <Trophy className="w-4 h-4 text-amber-500" />
          Science Quests & Badges ({completedCount}/{quests.length})
        </h3>
        <span className="text-xs font-black text-slate-900 flex items-center gap-1 bg-amber-300 border-2 border-slate-900 px-2 py-0.5 rounded-md shadow-[1px_1px_0px_0px_#0f172a]">
          <Award className="w-3.5 h-3.5 text-amber-800" />
          {completedCount * 100} XP
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {quests.map((quest) => (
          <div
            key={quest.id}
            className={`p-3 rounded-xl border-2 border-slate-900 transition-all flex items-start gap-3 shadow-[2px_2px_0px_0px_#0f172a] ${
              quest.isCompleted
                ? 'bg-amber-100 text-slate-900'
                : 'bg-white text-slate-800'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {quest.isCompleted ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              ) : (
                <Circle className="w-5 h-5 text-slate-400" />
              )}
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-extrabold text-xs text-slate-900">{quest.title}</span>
                {quest.isCompleted && (
                  <span className="text-[10px] font-black text-slate-900 bg-amber-300 px-1.5 py-0.5 rounded-md border border-slate-900">
                    {quest.rewardBadge}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 mt-1 font-medium leading-snug">{quest.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
