import { useCallback, useRef } from 'react';
import { loadSpeechSettings } from '../data/speech';
import { toSpokenRussian } from '../data/speakText';
import { fromSpeechSynthesisVoice, pickBestRussianVoice } from '../data/voices';
import { canSpeakRussian, noteMissingRussianVoice, waitAfterCancel } from '../data/speechGate';
import { synthesizeYandexSpeech, yandexTtsAvailableHere } from '../data/yandexTts';

interface SpeechOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  lang?: string;
  voice?: string;
  force?: boolean;
  onNoRussianVoice?: () => void;
}

let currentAudio: HTMLAudioElement | null = null;
let speakToken = 0;

function stopPlayback() {
  currentAudio?.pause();
  currentAudio = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function loadBrowserVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }
  const synth = window.speechSynthesis;
  const current = synth.getVoices();
  if (current.length > 0) return Promise.resolve(current);
  return new Promise((resolve) => {
    const finish = () => resolve(synth.getVoices());
    synth.addEventListener('voiceschanged', finish, { once: true });
    window.setTimeout(finish, 700);
  });
}

function pickUtteranceVoice(
  voices: SpeechSynthesisVoice[],
  preferredURI?: string
): SpeechSynthesisVoice | undefined {
  const mapped = voices.map(fromSpeechSynthesisVoice);
  const best = pickBestRussianVoice(mapped, preferredURI);
  if (!best) return undefined;
  return voices.find((voice) => voice.voiceURI === best.voiceURI);
}

export function useSpeech() {
  const isSpeakingRef = useRef(false);

  const speak = useCallback((text: string, options: SpeechOptions = {}) => {
    const prefs = loadSpeechSettings();
    if (!prefs.enabled && !options.force) return;

    const useYandex =
      (prefs.engine === 'yandex' || prefs.engine === 'auto') && yandexTtsAvailableHere();
    const yandexSpoken = toSpokenRussian(text, 'yandex');
    const browserSpoken = toSpokenRussian(text, 'browser');
    if (!yandexSpoken && !browserSpoken) return;

    const token = ++speakToken;
    stopPlayback();

    const playBrowser = async () => {
      if (!('speechSynthesis' in window)) {
        console.warn('Speech synthesis not supported');
        return;
      }
      const voices = await loadBrowserVoices();
      if (token !== speakToken) return;
      const mapped = voices.map(fromSpeechSynthesisVoice);
      if (!canSpeakRussian(mapped)) {
        if (noteMissingRussianVoice()) options.onNoRussianVoice?.();
        return;
      }
      await waitAfterCancel();
      if (token !== speakToken) return;
      const utterance = new SpeechSynthesisUtterance(browserSpoken);
      utterance.rate = options.rate ?? prefs.rate;
      utterance.pitch = options.pitch ?? prefs.pitch;
      utterance.volume = options.volume || 1;
      utterance.lang = options.lang || 'ru-RU';
      const chosen = pickUtteranceVoice(voices, options.voice || prefs.voiceURI);
      if (chosen) utterance.voice = chosen;
      utterance.onstart = () => {
        isSpeakingRef.current = true;
      };
      utterance.onend = () => {
        isSpeakingRef.current = false;
      };
      utterance.onerror = () => {
        isSpeakingRef.current = false;
      };
      isSpeakingRef.current = true;
      window.speechSynthesis.speak(utterance);
    };

    if (useYandex) {
      void waitAfterCancel().then(() => {
        if (token !== speakToken) return;
        return synthesizeYandexSpeech(yandexSpoken, {
          voice: prefs.yandexVoice,
          rate: options.rate ?? prefs.rate,
        });
      })
        .then((blob) => {
          if (!blob || token !== speakToken) return;
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          currentAudio = audio;
          audio.onended = () => {
            URL.revokeObjectURL(url);
            if (currentAudio === audio) currentAudio = null;
            isSpeakingRef.current = false;
          };
          audio.onerror = () => {
            URL.revokeObjectURL(url);
            isSpeakingRef.current = false;
            void playBrowser();
          };
          isSpeakingRef.current = true;
          return audio.play();
        })
        .catch(() => {
          if (token !== speakToken) return;
          void playBrowser();
        });
      return;
    }

    void playBrowser();
  }, []);

  const stop = useCallback(() => {
    speakToken += 1;
    stopPlayback();
    isSpeakingRef.current = false;
  }, []);

  const isSpeaking = useCallback(() => isSpeakingRef.current, []);

  return { speak, stop, isSpeaking };
}

export const yandexSpeechKitConfig = {
  apiKey: '',
  folderId: '',
  voice: 'alena',
  emotion: 'good',
  lang: 'ru-RU',
  speed: 0.92,
  format: 'mp3',
  sampleRate: '48000',
};

export const yandexGPTConfig = {
  apiKey: '',
  folderId: '',
  modelUri: '',
  temperature: 0.6,
  maxTokens: 2000,
};
