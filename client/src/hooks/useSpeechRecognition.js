import { useState, useEffect, useRef, useCallback } from 'react';

export function useSpeechRecognition(onResult) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef(null);
  // Accumulates all finalized text across the entire mic session
  const accumulatedRef = useRef('');

  // Stable callback ref so we don't re-create the recognition instance
  const onResultRef = useRef(onResult);
  useEffect(() => { onResultRef.current = onResult; }, [onResult]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.warn('Speech recognition not supported in this browser');
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;        // ✅ Keep listening until user clicks stop
    recognition.interimResults = true;     // Show words as they're spoken
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      // DON'T clear transcript here — we want to keep prior speech
    };

    recognition.onresult = (event) => {
      let sessionFinal = '';
      let sessionInterim = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          sessionFinal += text;
        } else {
          sessionInterim += text;
        }
      }

      // When we get a final result, append it to the accumulated text
      if (sessionFinal) {
        accumulatedRef.current = (accumulatedRef.current + ' ' + sessionFinal).trim();
        setTranscript(accumulatedRef.current);
        if (onResultRef.current) {
          onResultRef.current(accumulatedRef.current);
        }
      } else if (sessionInterim) {
        // Show accumulated + current interim for live preview
        const preview = (accumulatedRef.current + ' ' + sessionInterim).trim();
        setTranscript(preview);
        if (onResultRef.current) {
          onResultRef.current(preview);
        }
      }
    };

    recognition.onerror = (event) => {
      // "no-speech" and "aborted" are normal — don't treat as fatal
      if (event.error === 'no-speech' || event.error === 'aborted') {
        console.warn('Speech recognition:', event.error);
        return;
      }
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (_) {}
      }
    };
  }, []); // ✅ Created once, never re-created

  const startListening = useCallback(() => {
    if (recognitionRef.current && isSupported) {
      try {
        recognitionRef.current.start();
      } catch (err) {
        // If already running, stop and restart
        try { recognitionRef.current.stop(); } catch (_) {}
        setTimeout(() => {
          try { recognitionRef.current.start(); } catch (_) {}
        }, 150);
      }
    }
  }, [isSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (_) {}
      setIsListening(false);
    }
  }, []);

  // Reset accumulated text (call when user sends the message)
  const resetTranscript = useCallback(() => {
    accumulatedRef.current = '';
    setTranscript('');
  }, []);

  return {
    isListening,
    transcript,
    startListening,
    stopListening,
    isSupported,
    setTranscript,
    resetTranscript
  };
}
