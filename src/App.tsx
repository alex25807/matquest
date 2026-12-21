import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Theme, StudentProfile, QuestFocus } from './types';
import { saveProfile, createProfile, saveTestResult, clearData, mergeLevel } from './store';
import {
  STORAGE_KEY,
  emptyStored,
  loadData,
  loadStoredProgress,
  preferRicherProfile,
  readBackup,
  restoreFromBackup,
  writeAdoptedSave,
  StoredData,
} from './store';
import { useCloudSync } from './cloud/useCloudSync';
import { planCloudAdopt } from './cloud/cloudSession';
import { tiersFromTest } from './data/progress';
import { grantAchievements } from './data/achievements';
import StartScreen from './components/StartScreen';
import SettingsScreen from './components/SettingsScreen';
import TestScreen from './components/TestScreen';
import QuestScreen from './components/QuestScreen';
import ResultsScreen from './components/ResultsScreen';
import NewGameScreen from './components/NewGameScreen';

import PuzzleScreen from './components/PuzzleScreen';
import TopicHubScreen, { PracticeLaunch } from './components/TopicHubScreen';

type AppScreen =
  | 'start'
  | 'newgame'
  | 'settings'
  | 'test'
  | 'quest'
  | 'results'
  | 'exit'
  | 'confirm-reset'
  | 'puzzles'
  | 'topics'
  | 'practice';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('start');
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [theme, setTheme] = useState<Theme>('minecraft');
  const [questFocus, setQuestFocus] = useState<QuestFocus>('mixed');
  const [practice, setPractice] = useState<PracticeLaunch | null>(null);
  const [storageStatus, setStorageStatus] = useState<'ok' | 'empty' | 'corrupt'>('ok');
  const [backup, setBackup] = useState<StoredData | null>(null);
  const [saveWarning, setSaveWarning] = useState(false);
  const pendingCloudRef = useRef<StoredData | null>(null);
  const screenRef = useRef<AppScreen>(screen);
  screenRef.current = screen;

  const inActivePlay = (current: AppScreen) =>
    current === 'quest' || current === 'test' || current === 'puzzles' || current === 'practice';

  const takeAdopted = (incoming: StoredData) => {
    if (!writeAdoptedSave(incoming)) {
      setSaveWarning(true);
      return;
    }
    pendingCloudRef.current = null;
    setProfile(incoming.profile);
    if (incoming.profile) setTheme(incoming.profile.theme);
    setStorageStatus(incoming.profile ? 'ok' : 'empty');
    setBackup(readBackup());
  };

  const { cloud, notifySaved, forcePushNow } = useCloudSync({
    getLocal: () => loadData(),
    inQuest: () => inActivePlay(screenRef.current),
    applyAdopt: (incoming) => {
      if (planCloudAdopt(inActivePlay(screenRef.current)) === 'defer') {
        pendingCloudRef.current = incoming;
        return;
      }
      takeAdopted(incoming);
    },
    corrupt: storageStatus === 'corrupt',
  });

  const persist = (next: StudentProfile) => {
    if (!saveProfile(next)) setSaveWarning(true);
    else notifySaved(loadData());
  };

  // Загрузка данных при старте
  useEffect(() => {
    const data = loadStoredProgress();
    setStorageStatus(data.status);
    setBackup(data.backup);
    if (data.profile) {
      setProfile(data.profile);
      setTheme(data.profile.theme);
    }
  }, []);

  useEffect(() => {
    if (inActivePlay(screen)) return;
    const pending = pendingCloudRef.current;
    if (!pending) return;
    takeAdopted(pending);
  }, [screen]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const data = loadStoredProgress();
      if (data.status !== 'ok' || !data.profile) return;
      setProfile((current) => {
        if (!current) {
          setTheme(data.profile!.theme);
          return data.profile;
        }
        const chosen = preferRicherProfile(current, data.profile!);
        if (chosen.theme !== current.theme) setTheme(chosen.theme);
        return chosen;
      });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme);
    if (profile) {
      const updated = { ...profile, theme: newTheme };
      setProfile(updated);
      persist(updated);
    }
  };

  const handleStartNewGame = (name: string, age: number, grade: 3 | 4 | 5, selectedTheme: Theme) => {
    const newProfile = createProfile(name, age, selectedTheme, grade);
    setProfile(newProfile);
    setTheme(selectedTheme);
    persist(newProfile);
    setScreen('test');
  };

  const handleTestComplete = (score: number, total: number, level: number) => {
    if (profile) {
      const keptLevel = mergeLevel(profile, level);
      const withTiers = tiersFromTest({ ...profile, level: keptLevel }, score, total);
      const updated = grantAchievements(withTiers, { testScore: score, testTotal: total });
      setProfile(updated);
      persist(updated);

      saveTestResult({
        date: new Date().toISOString(),
        score,
        totalQuestions: total,
        level,
        topicsStrength: {},
      });
      notifySaved(loadData());
    }
    setScreen('results');
  };

  const handleUpdateProfile = (updatedProfile: StudentProfile) => {
    const awarded = grantAchievements(updatedProfile);
    setProfile(awarded);
    persist(awarded);
  };

  const handleStartAction = () => {
    if (profile) {
      setScreen('results');
    } else {
      setScreen('newgame');
    }
  };

  const handleContinueQuest = () => {
    if (profile) {
      setQuestFocus('mixed');
      setScreen('quest');
    } else {
      setScreen('newgame');
    }
  };

  const handleOpenPuzzles = () => {
    if (profile) {
      setScreen('puzzles');
    } else {
      setScreen('newgame');
    }
  };

  const handleOpenTopics = () => {
    if (profile) {
      setScreen('topics');
    } else {
      setScreen('newgame');
    }
  };

  const handleNewGameAction = () => {
    if (profile) {
      setScreen('confirm-reset');
    } else {
      setScreen('newgame');
    }
  };

  const handleExit = () => {
    setScreen('exit');
  };

  const withOverlay = (node: React.ReactNode) => (
    <>
      {saveWarning &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed top-4 left-1/2 z-[100] w-[min(92vw,28rem)] -translate-x-1/2 rounded-xl border border-yellow-400/60 bg-black/90 p-4 text-center shadow-lg">
            <p className="font-nunito text-yellow-100 text-sm mb-3">
              Не получилось сохранить прогресс. Проверь, не включён ли приватный режим, и попробуй ещё раз.
            </p>
            <button type="button" className="neon-btn text-sm" onClick={() => setSaveWarning(false)}>
              Понятно
            </button>
          </div>,
          document.body
        )}
      {node}
    </>
  );

  if (storageStatus === 'corrupt') {
    return withOverlay(
      <StorageRecovery
        theme={theme}
        hasBackup={Boolean(backup?.profile)}
        onRestore={() => {
          const restored = restoreFromBackup();
          if (restored?.profile) {
            setProfile(restored.profile);
            setTheme(restored.profile.theme);
            setBackup(restored);
            setStorageStatus('ok');
            setScreen('start');
            forcePushNow(restored);
            return;
          }
          setSaveWarning(true);
        }}
        onReset={() => {
          clearData();
          setProfile(null);
          setBackup(null);
          setStorageStatus('empty');
          setScreen('newgame');
          forcePushNow(emptyStored());
        }}
      />
    );
  }

  // Экран подтверждения сброса
  if (screen === 'confirm-reset') {
    return withOverlay(
      <div className={`min-h-screen flex flex-col items-center justify-center p-4 theme-${theme}`}>
        <div className="neon-border-pink rounded-2xl p-8 bg-black/60 backdrop-blur-sm text-center max-w-md w-full">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="font-orbitron text-xl neon-text-pink mb-4">НАЧАТЬ ЗАНОВО?</h2>
          <p className="text-white/80 font-nunito mb-6">
            Весь твой прогресс будет сброшен. Это действие нельзя отменить!
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setScreen('start')}
              className="neon-btn flex-1"
            >
              ← ОТМЕНА
            </button>
            <button
              onClick={() => {
                clearData();
                setProfile(null);
                setScreen('newgame');
                forcePushNow(emptyStored());
              }}
              className="neon-btn-pink flex-1"
            >
              🗑️ СБРОСИТЬ
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Экран прощания
  if (screen === 'exit') {
    return withOverlay(
      <div className={`min-h-screen flex flex-col items-center justify-center p-4 theme-${theme} relative overflow-hidden`}>
        {/* Animated background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(30)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full opacity-20 animate-float"
              style={{
                width: Math.random() * 12 + 4 + 'px',
                height: Math.random() * 12 + 4 + 'px',
                left: Math.random() * 100 + '%',
                top: Math.random() * 100 + '%',
                backgroundColor: ['#00f3ff', '#ff00e4', '#39ff14', '#fff700'][Math.floor(Math.random() * 4)],
                animationDelay: Math.random() * 3 + 's',
                animationDuration: Math.random() * 3 + 2 + 's',
              }}
            />
          ))}
        </div>

        <div className="relative z-10 text-center max-w-md">
          <div className="text-8xl mb-6 animate-float">👋</div>
          <h1 className="font-orbitron text-3xl md:text-4xl neon-text-blue mb-4">
            ДО ВСТРЕЧИ!
          </h1>
          {profile && (
            <p className="font-nunito text-xl text-white/80 mb-2">
              Спасибо за игру, <span className="neon-text-green font-bold">{profile.name}</span>!
            </p>
          )}
          <p className="font-nunito text-lg text-white/60 mb-8">
            Ты стал умнее сегодня! Математика — это суперсила! 💪
          </p>

          <div className="neon-border-blue rounded-xl p-4 bg-black/40 mb-6">
            <p className="font-nunito text-white/80 text-sm">
              🌟 Запомни: каждый день практики делает тебя сильнее!
              Возвращайся, когда будешь готов к новым приключениям!
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <button
              onClick={() => setScreen('start')}
              className="neon-btn-green text-lg py-4"
            >
              🔙 ВЕРНУТЬСЯ В ИГРУ
            </button>
            <button
              onClick={() => window.location.reload()}
              className="neon-btn-pink"
            >
              🔄 ПЕРЕЗАГРУЗИТЬ СТРАНИЦУ
            </button>
          </div>
        </div>
      </div>
    );
  }

  return withOverlay(
    (() => {
  switch (screen) {
    case 'start':
      return (
        <StartScreen
          onStart={handleStartAction}
          onContinueQuest={handleContinueQuest}
          onSettings={() => setScreen('settings')}
          onNewGame={handleNewGameAction}
          onExit={handleExit}
          onPuzzles={handleOpenPuzzles}
          onChooseTopic={handleOpenTopics}
          onStartTables={() => {
            setQuestFocus('multiplication_table');
            setScreen('quest');
          }}
          onStartMeasures={() => {
            setQuestFocus('measures');
            setScreen('quest');
          }}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      );
    case 'newgame':
      return (
        <NewGameScreen
          onStart={handleStartNewGame}
          onBack={() => setScreen('start')}
          theme={theme}
          onThemeChange={handleThemeChange}
        />
      );
    case 'settings':
      return (
        <SettingsScreen
          profile={profile}
          onBack={() => setScreen('start')}
          onUpdateProfile={handleUpdateProfile}
          theme={theme}
          cloud={cloud}
        />
      );
    case 'test':
      return profile ? (
        <TestScreen
          profile={profile}
          onComplete={handleTestComplete}
          theme={theme}
        />
      ) : null;
    case 'quest':
      return profile ? (
        <QuestScreen
          profile={profile}
          onUpdateProfile={handleUpdateProfile}
          onBack={() => setScreen('start')}
          theme={theme}
          focus={questFocus}
        />
      ) : (
        <NeedHero theme={theme} onCreate={() => setScreen('newgame')} />
      );
    case 'results':
      return profile ? (
        <ResultsScreen
          profile={profile}
          onBack={() => setScreen('start')}
          onStartQuest={() => {
            setQuestFocus('mixed');
            setScreen('quest');
          }}
          onStartTables={() => {
            setQuestFocus('multiplication_table');
            setScreen('quest');
          }}
          onStartMeasures={() => {
            setQuestFocus('measures');
            setScreen('quest');
          }}
          onRetest={() => setScreen('test')}
          onPuzzles={() => setScreen('puzzles')}
          onChooseTopic={handleOpenTopics}
          onUpdateProfile={handleUpdateProfile}
          theme={theme}
        />
      ) : null;
    case 'topics':
      return profile ? (
        <TopicHubScreen
          profile={profile}
          theme={theme}
          onBack={() => setScreen('start')}
          onPractice={(launch) => {
            setPractice(launch);
            setQuestFocus(launch.topic);
            setScreen('practice');
          }}
        />
      ) : (
        <NeedHero theme={theme} onCreate={() => setScreen('newgame')} />
      );
    case 'practice':
      return profile && practice ? (
        <QuestScreen
          profile={profile}
          onUpdateProfile={handleUpdateProfile}
          onBack={() => setScreen('topics')}
          theme={theme}
          focus={practice.topic}
          questionsPerRound={5}
          practiceTier={practice.tier}
          variant="practice"
        />
      ) : (
        <NeedHero theme={theme} onCreate={() => setScreen('newgame')} />
      );
    case 'puzzles':
      return profile ? (
        <PuzzleScreen
          profile={profile}
          onUpdateProfile={handleUpdateProfile}
          onBack={() => setScreen('start')}
          theme={theme}
        />
      ) : (
        <NeedHero theme={theme} onCreate={() => setScreen('newgame')} />
      );
    default:
      return null;
  }
    })()
  );
}

function StorageRecovery({
  theme,
  hasBackup,
  onRestore,
  onReset,
}: {
  theme: Theme;
  hasBackup: boolean;
  onRestore: () => void;
  onReset: () => void;
}) {
  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 theme-${theme}`}>
      <div className="neon-border-pink rounded-2xl p-8 bg-black/60 backdrop-blur-sm text-center max-w-md w-full">
        <div className="text-6xl mb-4">⚠️</div>
        <h2 className="font-orbitron text-xl neon-text-pink mb-4">ПРОГРЕСС НЕ ПРОЧИТАЛСЯ</h2>
        <p className="text-white/80 font-nunito mb-6">
          {hasBackup
            ? 'Сохранение повреждено, но есть резервная копия. Можно вернуть героя или начать заново.'
            : 'Сохранение повреждено, и запасной копии нет. Можно начать заново — старый файл мы не затираем, пока ты не выберешь.'}
        </p>
        <div className="flex flex-col gap-3">
          {hasBackup && (
            <button type="button" onClick={onRestore} className="neon-btn-green w-full py-4">
              ВЕРНУТЬ КОПИЮ
            </button>
          )}
          <button type="button" onClick={onReset} className="neon-btn-pink w-full py-4">
            НАЧАТЬ ЗАНОВО
          </button>
        </div>
      </div>
    </div>
  );
}

function NeedHero({ theme, onCreate }: { theme: Theme; onCreate: () => void }) {
  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 theme-${theme}`}>
      <div className="neon-border-blue rounded-2xl p-8 bg-black/60 backdrop-blur-sm text-center max-w-md w-full">
        <div className="text-5xl mb-4">🦸</div>
        <h2 className="font-orbitron text-xl neon-text-blue mb-3">СНАЧАЛА СОЗДАЙ ГЕРОЯ</h2>
        <p className="font-nunito text-white/80 mb-6">
          Чтобы идти в квест, выбрать тему или решать головоломки, нужно имя и класс.
        </p>
        <button onClick={onCreate} className="neon-btn-green w-full">
          СОЗДАТЬ ГЕРОЯ
        </button>
      </div>
    </div>
  );
}
