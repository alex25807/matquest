import React, { useEffect, useState } from 'react';
import { Theme, StudentProfile } from '../types';
import { loadBrowserVoices, useSpeech } from '../hooks/useSpeech';
import { loadSpeechSettings, saveSpeechSettings, SpeechSettings } from '../data/speech';
import { VOICE_TEST_PHRASE } from '../data/speakText';
import { MISSING_RU_VOICE_HINT } from '../data/speechGate';
import { fromSpeechSynthesisVoice, isRussianVoice, pickBestRussianVoice } from '../data/voices';
import { clampProfile } from '../data/progress';
import { gradeFromAge, schoolGrade, SchoolGrade } from '../store';

interface SettingsScreenProps {
  profile: StudentProfile | null;
  onBack: () => void;
  onUpdateProfile: (profile: StudentProfile) => void;
  theme: Theme;
}

export default function SettingsScreen({ profile, onBack, onUpdateProfile, theme }: SettingsScreenProps) {
  const [name, setName] = useState(profile?.name || '');
  const [age, setAge] = useState(profile?.age || 10);
  const [grade, setGrade] = useState<SchoolGrade>(schoolGrade(profile?.grade, profile?.age || 10));
  const [gradeTouched, setGradeTouched] = useState(Boolean(profile));
  const storedSpeech = loadSpeechSettings();
  const [voiceEnabled, setVoiceEnabled] = useState(storedSpeech.enabled);
  const [voiceSpeed, setVoiceSpeed] = useState(storedSpeech.rate);
  const [voicePitch, setVoicePitch] = useState(storedSpeech.pitch);
  const [voiceURI, setVoiceURI] = useState(storedSpeech.voiceURI);
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [ruHint, setRuHint] = useState('');
  const { speak } = useSpeech();

  useEffect(() => {
    void loadBrowserVoices().then((list) => {
      const ru = list.filter(isRussianVoice);
      setBrowserVoices(ru.length > 0 ? ru : list);
    });
  }, []);

  const handleAge = (next: number) => {
    if (!gradeTouched) setGrade(gradeFromAge(next));
    setAge(next);
  };

  const persistVoice = (patch: Partial<SpeechSettings>) => {
    saveSpeechSettings({
      enabled: patch.enabled ?? voiceEnabled,
      rate: patch.rate ?? voiceSpeed,
      pitch: patch.pitch ?? voicePitch,
      voiceURI: patch.voiceURI ?? voiceURI,
    });
  };

  const handleSave = () => {
    persistVoice({});
    if (profile && name) {
      onUpdateProfile(clampProfile({ ...profile, name, age, grade }));
      speak('Настройки сохранены. Продолжаем.', { force: true });
    }
    onBack();
  };

  const handleTestVoice = () => {
    persistVoice({});
    speak(
      `Привет, ${name || 'друг'}. Это проверка голоса. ${VOICE_TEST_PHRASE}`,
      {
        rate: voiceSpeed,
        pitch: voicePitch,
        voice: voiceURI,
        force: true,
        onNoRussianVoice: () => setRuHint(MISSING_RU_VOICE_HINT),
      }
    );
  };

  const bestHint = pickBestRussianVoice(browserVoices.map(fromSpeechSynthesisVoice));

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 theme-${theme} relative overflow-y-auto`}>
      <div className="w-full max-w-md py-6">
        <h1 className="font-orbitron text-3xl neon-text-purple text-center mb-8">
          ⚙️ НАСТРОЙКИ
        </h1>

        <div className="space-y-6">
          {/* Name */}
          <div className="neon-border-blue rounded-xl p-4 bg-black/30">
            <label className="font-orbitron text-sm text-white/80 block mb-2">
              👤 ИМЯ ГЕРОЯ
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Введи своё имя"
              className="w-full bg-black/50 border border-white/20 rounded-lg p-3 text-white font-nunito text-lg focus:outline-none focus:border-[#00f3ff] transition-colors"
            />
          </div>

          {/* Age */}
          <div className="neon-border-blue rounded-xl p-4 bg-black/30">
            <label className="font-orbitron text-sm text-white/80 block mb-2">
              🎂 ВОЗРАСТ: <span className="font-digits">{age}</span> лет
            </label>
            <input
              type="range"
              min="7"
              max="14"
              value={age}
              onChange={(e) => handleAge(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#00f3ff]"
            />
            <div className="flex justify-between text-white/50 text-xs mt-1">
              <span>7 лет</span>
              <span>14 лет</span>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4">
              {([3, 4, 5] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setGradeTouched(true);
                    setGrade(item);
                  }}
                  className={`rounded-lg py-2 font-orbitron text-xs ${
                    grade === item
                      ? 'border-2 border-yellow-400 bg-yellow-400/20 text-yellow-200'
                      : 'border border-white/20 bg-black/30 text-white/70'
                  }`}
                >
                  {item} класс
                </button>
              ))}
            </div>
            <p className="text-white/50 text-xs mt-2 font-nunito">
              По возрасту предлагаем {gradeFromAge(age)} класс. Класс задаёт, с каких задач начинать. Уже открытая сложность не снижается.
            </p>
          </div>

          {/* Voice */}
          <div className="neon-border-green rounded-xl p-4 bg-black/30">
            <label className="font-orbitron text-sm text-white/80 block mb-2">
              🔊 ГОЛОСОВОЕ СОПРОВОЖДЕНИЕ
            </label>
            <div className="flex items-center gap-3 mb-3">
              <button
                onClick={() => {
                  const next = !voiceEnabled;
                  setVoiceEnabled(next);
                  persistVoice({ enabled: next });
                }}
                className={`px-4 py-2 rounded-lg font-bold transition-all ${voiceEnabled ? 'bg-green-500/30 border border-green-400 text-green-400' : 'bg-red-500/30 border border-red-400 text-red-400'}`}
              >
                {voiceEnabled ? '🔊 ВКЛ' : '🔇 ВЫКЛ'}
              </button>
              <button
                onClick={handleTestVoice}
                className="neon-btn-green px-4 py-2 text-sm"
              >
                ▶ ТЕСТ
              </button>
            </div>
            <p className="text-white/50 text-xs font-nunito mb-3">
              Голос браузера. Тест произносит «отрезали» и «ещё». На экране ударение не рисуем — только в голосе.
            </p>
            {ruHint && <p className="text-yellow-200 text-xs font-nunito mb-3">{ruHint}</p>}
            {voiceEnabled && (
              <div className="space-y-3">
                <div>
                  <label className="text-white/60 text-sm block mb-1">Голос</label>
                  <select
                    value={voiceURI}
                    onChange={(e) => {
                      const next = e.target.value;
                      setVoiceURI(next);
                      persistVoice({ voiceURI: next });
                    }}
                    className="w-full bg-black/50 border border-white/20 rounded-lg p-2 text-white font-nunito text-sm"
                  >
                    <option value="">Авто: самый естественный русский</option>
                    {browserVoices.map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </select>
                  {bestHint && !voiceURI && (
                    <p className="text-white/40 text-xs mt-1">Сейчас выбран: {bestHint.name}</p>
                  )}
                </div>
                <div>
                  <label className="text-white/60 text-sm block mb-1">Скорость: {voiceSpeed}</label>
                  <input
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.1"
                    value={voiceSpeed}
                    onChange={(e) => {
                      const next = parseFloat(e.target.value);
                      setVoiceSpeed(next);
                      persistVoice({ rate: next });
                    }}
                    className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#39ff14]"
                  />
                </div>
                <div>
                  <label className="text-white/60 text-sm block mb-1">Высота: {voicePitch}</label>
                  <input
                    type="range"
                    min="0.8"
                    max="1.2"
                    step="0.05"
                    value={voicePitch}
                    onChange={(e) => {
                      const next = parseFloat(e.target.value);
                      setVoicePitch(next);
                      persistVoice({ pitch: next });
                    }}
                    className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#39ff14]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Buttons */}
          <div className="flex gap-3">
            <button onClick={onBack} className="neon-btn flex-1">
              ← НАЗАД
            </button>
            <button onClick={handleSave} className="neon-btn-green flex-1">
              💾 СОХРАНИТЬ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
