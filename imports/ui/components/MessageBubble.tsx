import React, { useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { Meteor } from 'meteor/meteor';
import type { SessionTurn, TargetLanguage } from '/imports/api/collections';

interface Props {
  turn: SessionTurn;
  language: TargetLanguage;
  onPlayAudio?: (text: string) => void;
}

export const MessageBubble: React.FC<Props> = ({ turn, onPlayAudio }) => {
  const [exerciseAnswer, setExerciseAnswer] = useState('');
  const [exerciseResult, setExerciseResult] = useState<{ isCorrect: boolean; feedback: string } | null>(null);
  const [checking, setChecking] = useState(false);

  const isUser = turn.role === 'user';

  const handleExerciseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exerciseAnswer.trim() || !turn._id) return;

    setChecking(true);
    try {
      const result = await Meteor.callAsync('ai.checkExercise', turn.sessionId, turn._id, exerciseAnswer);
      setExerciseResult(result);
    } catch (err: any) {
      console.error('Exercise check error:', err);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className={`message-bubble ${isUser ? 'user' : 'tutor'}`}>
      <div className="bubble-content">
        <div>{turn.content}</div>

        {/* Speaker icon for TTS */}
        {!isUser && onPlayAudio && (
          <span
            className="speaker-icon ms-2"
            onClick={() => onPlayAudio(turn.content)}
            title="Listen"
            style={{ cursor: 'pointer', fontSize: '0.85rem', opacity: 0.6 }}
          >
            &#128264;
          </span>
        )}
      </div>

      {/* Corrections */}
      {turn.corrections && turn.corrections.length > 0 && (
        <div className="correction-block">
          {turn.corrections.map((c, i) => (
            <div key={i} className="mb-1">
              <span className="correction-original">{c.original}</span>
              {' → '}
              <span className="correction-fixed">{c.corrected}</span>
              <div className="text-muted" style={{ fontSize: '0.85rem' }}>{c.explanation}</div>
            </div>
          ))}
        </div>
      )}

      {/* Micro-lesson */}
      {turn.messageType === 'micro-lesson' && (
        <div className="micro-lesson">
          <small className="text-muted fw-semibold">MINI LESSON</small>
        </div>
      )}

      {/* Exercise */}
      {turn.exercise && !turn.exerciseAttempt && !exerciseResult && (
        <div className="exercise-card">
          <div className="exercise-type">{turn.exercise.type.replace('-', ' ')}</div>
          <div className="mt-2 fw-medium">{turn.exercise.prompt}</div>
          {turn.exercise.options && (
            <div className="mt-2">
              {turn.exercise.options.map((opt, i) => (
                <Form.Check
                  key={i}
                  type="radio"
                  name={`exercise-${turn._id}`}
                  label={opt}
                  value={opt}
                  onChange={(e) => setExerciseAnswer(e.target.value)}
                  className="mb-1"
                />
              ))}
            </div>
          )}
          {!turn.exercise.options && (
            <Form onSubmit={handleExerciseSubmit} className="mt-2">
              <Form.Control
                size="sm"
                value={exerciseAnswer}
                onChange={(e) => setExerciseAnswer(e.target.value)}
                placeholder="Your answer..."
              />
            </Form>
          )}
          {turn.exercise.hint && (
            <small className="text-muted d-block mt-1">Hint: {turn.exercise.hint}</small>
          )}
          <Button
            size="sm"
            variant="success"
            className="mt-2"
            onClick={handleExerciseSubmit}
            disabled={!exerciseAnswer.trim() || checking}
          >
            {checking ? 'Checking...' : 'Submit'}
          </Button>
        </div>
      )}

      {/* Exercise result */}
      {(exerciseResult || turn.exerciseAttempt) && (
        <div className={`exercise-card ${(exerciseResult?.isCorrect ?? turn.exerciseAttempt?.isCorrect) ? 'border-success' : 'border-danger'}`}>
          <strong>{(exerciseResult?.isCorrect ?? turn.exerciseAttempt?.isCorrect) ? 'Correct!' : 'Not quite'}</strong>
          <div>{exerciseResult?.feedback ?? turn.exerciseAttempt?.feedback}</div>
        </div>
      )}

      {/* Timestamp */}
      <div className={`text-muted mt-1 ${isUser ? 'text-end' : ''}`} style={{ fontSize: '0.7rem' }}>
        {new Date(turn.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        {turn.voiceUsed && ' (voice)'}
      </div>
    </div>
  );
};
