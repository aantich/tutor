import React, { useState, useRef, useCallback } from 'react';
import { Button } from 'react-bootstrap';
import { Meteor } from 'meteor/meteor';
import type { TargetLanguage } from '/imports/api/collections';

interface Props {
  language: TargetLanguage;
  onTranscription: (text: string) => void;
  disabled?: boolean;
}

export const VoiceRecorder: React.FC<Props> = ({ language, onTranscription, disabled }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());

        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const arrayBuffer = await blob.arrayBuffer();
        const base64 = btoa(
          new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
        );

        setIsTranscribing(true);
        try {
          const result = await Meteor.callAsync('ai.stt', base64, language);
          if (result.text) {
            onTranscription(result.text);
          }
        } catch (err: any) {
          setError('Transcription failed. Please try typing instead.');
          console.error('STT error:', err);
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err: any) {
      if (err.name === 'NotAllowedError') {
        setError('Microphone access denied. Please enable it in your browser settings.');
      } else {
        setError('Could not access microphone.');
      }
    }
  }, [language, onTranscription]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, [isRecording]);

  const handleClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <div className="d-flex align-items-center gap-2">
      <Button
        className={`voice-btn ${isRecording ? 'recording' : ''}`}
        variant={isRecording ? 'danger' : 'outline-secondary'}
        onClick={handleClick}
        disabled={disabled || isTranscribing}
        title={isRecording ? 'Stop recording' : 'Start recording'}
      >
        {isTranscribing ? (
          <span className="spinner-border spinner-border-sm" />
        ) : isRecording ? (
          '&#9632;'
        ) : (
          '&#127908;'
        )}
      </Button>
      {isRecording && <small className="text-danger fw-medium">Recording...</small>}
      {isTranscribing && <small className="text-muted">Transcribing...</small>}
      {error && <small className="text-danger">{error}</small>}
    </div>
  );
};
