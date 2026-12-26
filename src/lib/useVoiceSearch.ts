import { useCallback, useEffect, useRef, useState } from 'react';

interface BrowserSpeechRecognitionResultEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: BrowserSpeechRecognitionResultEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function friendlySpeechError(code?: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Mic is blocked. Please allow Mic in your browser, or type the item name.';
    case 'audio-capture':
      return 'No microphone found on this device. Please type the item name.';
    case 'no-speech':
      return 'Did not hear anything. Tap the Mic and speak clearly.';
    case 'network':
      return 'Voice search needs internet right now. Please try again or type.';
    default:
      return 'Could not hear clearly. Tap Mic again or type the item name.';
  }
}

/**
 * Free, built-in browser voice search (no external API or key).
 * Lets elders, busy parents, or kids speak an item name like "kaju" or "sugar".
 */
export function useVoiceSearch(onResult: (transcript: string) => void) {
  const [supported, setSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const errorTimerRef = useRef<number | null>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const showError = useCallback((msg: string) => {
    setErrorMessage(msg);
    if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
    errorTimerRef.current = window.setTimeout(() => {
      setErrorMessage(null);
    }, 4500);
  }, []);

  useEffect(() => {
    setSupported(Boolean(getSpeechRecognitionCtor()));
    return () => {
      if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  const toggleListening = useCallback(() => {
    setErrorMessage(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      showError('Voice search is not supported in this browser. Try Chrome or type the item.');
      return;
    }

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      setIsListening(false);
      return;
    }

    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore abort errors
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setErrorMessage(null);
        setIsListening(true);
      };
      recognition.onend = () => setIsListening(false);
      recognition.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
        setIsListening(false);
        if (event?.error !== 'aborted') {
          showError(friendlySpeechError(event?.error));
        }
      };
      recognition.onresult = (event: BrowserSpeechRecognitionResultEvent) => {
        const spoken = event.results?.[0]?.[0]?.transcript?.trim();
        if (spoken) {
          setErrorMessage(null);
          onResultRef.current(spoken.replace(/[.,!?]+$/g, ''));
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      showError('Mic could not start. Please allow Mic access or type the item name.');
    }
  }, [isListening, showError]);

  return { supported, isListening, errorMessage, toggleListening };
}
