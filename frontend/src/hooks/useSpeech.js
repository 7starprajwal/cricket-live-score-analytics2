
import { useCallback, useEffect, useRef, useState } from "react";

const getRecognition = () =>
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

export const speechInputSupported = Boolean(
  typeof window !== "undefined" &&
    (window.SpeechRecognition || window.webkitSpeechRecognition)
);

export const speechOutputSupported =
  typeof window !== "undefined" && "speechSynthesis" in window;

const ERRORS = {
  "not-allowed":
    "Microphone permission was denied. Allow it in browser settings, or type instead.",
  "service-not-allowed":
    "Speech recognition is blocked in this browser. Type instead.",
  "no-speech": "No speech was heard. Please try again.",
  "audio-capture": "No microphone was found.",
  network: "Speech recognition needs a network connection.",
};

/**
 * Supports language-specific microphone recognition.
 * Examples: en-IN, kn-IN, hi-IN, ta-IN, te-IN.
 */
export function useSpeechInput(onText) {
  const recognitionRef = useRef(null);
  const callbackRef = useRef(onText);

  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    callbackRef.current = onText;
  }, [onText]);

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;

    if (recognition) {
      try {
        recognition.abort();
      } catch {
        // Recognition may already have stopped.
      }
    }

    setListening(false);
  }, []);

  const start = useCallback((language = "en-IN") => {
    const Recognition = getRecognition();

    if (!Recognition || recognitionRef.current) return;

    setError("");

    const recognition = new Recognition();
    recognition.lang = language;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const text = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join(" ")
        .trim();

      if (text) {
        callbackRef.current(text);
      }
    };

    recognition.onerror = (event) => {
      if (event.error !== "aborted") {
        setError(
          ERRORS[event.error] || "Speech recognition failed. Please type instead."
        );
      }
    };

    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
      setListening(false);
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setError("Could not start the microphone. Please try again.");
    }
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors.
      }
      recognitionRef.current = null;
    };
  }, []);

  return { listening, error, start, stop };
}

/**
 * Detect the script used in the AI response.
 * This helps choose a matching speech voice when available.
 */
function detectLanguage(text) {
  const scripts = [
    { lang: "kn-IN", regex: /[\u0C80-\u0CFF]/ },
    { lang: "hi-IN", regex: /[\u0900-\u097F]/ },
    { lang: "ta-IN", regex: /[\u0B80-\u0BFF]/ },
    { lang: "te-IN", regex: /[\u0C00-\u0C7F]/ },
    { lang: "ml-IN", regex: /[\u0D00-\u0D7F]/ },
    { lang: "bn-IN", regex: /[\u0980-\u09FF]/ },
    { lang: "gu-IN", regex: /[\u0A80-\u0AFF]/ },
    { lang: "pa-IN", regex: /[\u0A00-\u0A7F]/ },
    { lang: "or-IN", regex: /[\u0B00-\u0B7F]/ },
    { lang: "ur-IN", regex: /[\u0600-\u06FF]/ },
  ];

  return scripts.find(({ regex }) => regex.test(text))?.lang || "en-IN";
}

const plain = (text) =>
  String(text)
    .replace(/```[\s\S]*?```/g, " code omitted ")
    .replace(/https?:\/\/\S+/g, " link omitted ")
    .replace(/[*_`#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();

function chunks(text) {
  const sentences = text.match(/[^.!?।]+[.!?।]*/g) || [text];
  const result = [];
  let current = "";

  for (const sentence of sentences) {
    if (current && (current + sentence).length > 220) {
      result.push(current.trim());
      current = sentence;
    } else {
      current += sentence;
    }
  }

  if (current.trim()) result.push(current.trim());

  return result;
}

function selectVoice(language) {
  const voices = window.speechSynthesis.getVoices();

  if (!voices.length) return null;

  const baseLanguage = language.split("-")[0].toLowerCase();

  return (
    voices.find(
      (voice) => voice.lang.toLowerCase() === language.toLowerCase()
    ) ||
    voices.find(
      (voice) =>
        voice.lang.toLowerCase().split("-")[0] === baseLanguage
    ) ||
    null
  );
}

/**
 * Speaks the response in a matching installed browser voice, if available.
 */
export function useSpeechOutput() {
  const [speakingId, setSpeakingId] = useState(null);
  const activeIdRef = useRef(null);

  const stop = useCallback(() => {
    activeIdRef.current = null;

    if (speechOutputSupported) {
      window.speechSynthesis.cancel();
    }

    setSpeakingId(null);
  }, []);

  const speak = useCallback((id, text) => {
    if (!speechOutputSupported) return;

    const cleanedText = plain(text);
    if (!cleanedText) return;

    const language = detectLanguage(cleanedText);
    const parts = chunks(cleanedText);

    window.speechSynthesis.cancel();

    activeIdRef.current = id;
    setSpeakingId(id);

    parts.forEach((part, index) => {
      const utterance = new SpeechSynthesisUtterance(part);
      const voice = selectVoice(language);

      utterance.lang = language;
      utterance.rate = 0.95;
      utterance.pitch = 1;

      if (voice) {
        utterance.voice = voice;
      }

      utterance.onend = () => {
        if (
          index === parts.length - 1 &&
          activeIdRef.current === id
        ) {
          activeIdRef.current = null;
          setSpeakingId(null);
        }
      };

      utterance.onerror = () => {
        if (activeIdRef.current === id) {
          activeIdRef.current = null;
          setSpeakingId(null);
        }
      };

      window.speechSynthesis.speak(utterance);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (speechOutputSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return { speakingId, speak, stop };
}
