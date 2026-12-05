import React, { useState } from 'react';
import { StudentProfile, Theme, Tier, TopicId } from '../types';
import { LESSON_GROUPS, Lesson, lessons } from '../data/lessons';
import { TIER_NAMES, TOPIC_LABELS, getTopicTier } from '../data/generators';
import { useSpeech } from '../hooks/useSpeech';

export type PracticeLaunch = {
  topic: TopicId;
  tier: Tier;
};

interface TopicHubScreenProps {
  profile: StudentProfile;
  theme: Theme;
  onBack: () => void;
  onPractice: (launch: PracticeLaunch) => void;
}

export default function TopicHubScreen({ profile, theme, onBack, onPractice }: TopicHubScreenProps) {
  const [openId, setOpenId] = useState<TopicId | null>(null);
  const { speak } = useSpeech();
  const lesson = openId ? lessons.find((item) => item.id === openId) : undefined;

  const start = (item: Lesson, shift: -1 | 0 | 1) => {
    const current = getTopicTier(profile, item.id);
    const tier = Math.max(1, Math.min(4, current + shift)) as Tier;
    onPractice({ topic: item.id, tier });
  };

  if (lesson) {
    const current = getTopicTier(profile, lesson.id);
    const solved = profile.topicCorrect?.[lesson.id] ?? 0;
    const canEasier = current > 1;
    const canDeeper = current < 4;

    return (
      <div className={`min-h-screen flex flex-col p-4 theme-${theme} relative overflow-y-auto`}>
        <div className="max-w-2xl mx-auto w-full py-4">
          <button onClick={() => setOpenId(null)} className="text-white/60 hover:text-white text-sm font-nunito mb-4">
            ← Ко всем темам
          </button>
          <div className="text-5xl mb-2">{lesson.emoji}</div>
          <h1 className="font-orbitron text-2xl neon-text-blue mb-2">{lesson.title}</h1>
          <p className="font-nunito text-white/70 mb-4">
            Ступень: {TIER_NAMES[current]} · решено в квесте и практике: {solved}
          </p>
          <div className="neon-border-blue rounded-xl p-4 bg-black/40 mb-4">
            <h2 className="font-orbitron text-sm neon-text-yellow mb-2">КАК ЭТО УСТРОЕНО</h2>
            <p className="font-nunito text-white/85 leading-relaxed">{lesson.explanation}</p>
          </div>
          <div className="neon-border-green rounded-xl p-4 bg-black/40 mb-6">
            <h2 className="font-orbitron text-sm neon-text-green mb-2">ПРИМЕР</h2>
            <p className="font-nunito text-white font-bold mb-2">{lesson.example.prompt}</p>
            <ul className="font-nunito text-white/80 text-sm space-y-1 mb-2">
              {lesson.example.steps.map((step) => (
                <li key={step}>• {step}</li>
              ))}
            </ul>
            <p className="font-nunito text-green-300 font-bold">Ответ: {lesson.example.answer}</p>
          </div>
          <button
            onClick={() => start(lesson, 0)}
            className="neon-btn-green w-full mb-3 py-4"
          >
            Потренироваться
          </button>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <button
              type="button"
              disabled={!canEasier}
              onClick={() => start(lesson, -1)}
              className="neon-btn py-3 disabled:opacity-40"
            >
              Повторить проще
            </button>
            <button
              type="button"
              disabled={!canDeeper}
              onClick={() => start(lesson, 1)}
              className="neon-btn-purple py-3 disabled:opacity-40"
            >
              Чуть глубже
            </button>
          </div>
          <p className="text-white/45 text-xs font-nunito text-center mb-4">
            «Проще» и «глубже» меняют только этот набор. Ступень темы в квесте сама не падает.
            Практика сохраняет верные ответы. Квест со смешанными сюжетами никуда не делся.
          </p>
          <button onClick={onBack} className="neon-btn-pink w-full">
            ← НА ГЛАВНУЮ
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col p-4 theme-${theme} relative overflow-y-auto`}>
      <div className="max-w-2xl mx-auto w-full py-4">
        <h1 className="font-orbitron text-3xl neon-text-blue text-center mb-2">ВЫБРАТЬ ТЕМУ</h1>
        <p className="font-nunito text-white/70 text-center mb-6">
          Сначала коротко повтори правило, потом реши набор задач по этой теме.
        </p>

        {LESSON_GROUPS.map((group) => (
          <div key={group.id} className="mb-6">
            <h2 className="font-orbitron text-sm neon-text-yellow mb-3">{group.title}</h2>
            <div className="grid grid-cols-1 gap-3">
              {lessons
                .filter((item) => item.group === group.id)
                .map((item) => {
                  const tier = getTopicTier(profile, item.id);
                  const solved = profile.topicCorrect?.[item.id] ?? 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setOpenId(item.id);
                        speak(`${item.title}. ${item.blurb}`);
                      }}
                      className="text-left neon-border-blue rounded-xl p-4 bg-black/40 hover:bg-black/55 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className="text-3xl">{item.emoji}</div>
                        <div className="flex-1">
                          <div className="font-orbitron text-white text-sm mb-1">{item.title}</div>
                          <p className="font-nunito text-white/70 text-sm">{item.blurb}</p>
                          <p className="font-nunito text-white/45 text-xs mt-2">
                            {TOPIC_LABELS[item.id]} · {TIER_NAMES[tier]} · решено {solved}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        ))}

        <button onClick={onBack} className="neon-btn w-full">
          ← НА ГЛАВНУЮ
        </button>
      </div>
    </div>
  );
}
