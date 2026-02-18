import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Container, Form, Button, Badge, Dropdown } from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import { useTracker } from 'meteor/react-meteor-data';
import { Meteor } from 'meteor/meteor';
import {
  TutoringSessionsCollection,
  SessionTurnsCollection,
  LANGUAGE_NAMES,
} from '/imports/api/collections';
import { MessageBubble } from '../components/MessageBubble';
import { TypingIndicator } from '../components/TypingIndicator';
import { VoiceRecorder } from '../components/VoiceRecorder';

export const TutorChatPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { session, turns, isLoading } = useTracker(() => {
    if (!sessionId) return { session: null, turns: [], isLoading: true };

    const sub1 = Meteor.subscribe('sessions');
    const sub2 = Meteor.subscribe('sessionTurns', sessionId);

    return {
      session: TutoringSessionsCollection.findOne(sessionId),
      turns: SessionTurnsCollection.find({ sessionId }, { sort: { timestamp: 1 } }).fetch(),
      isLoading: !sub1.ready() || !sub2.ready(),
    };
  }, [sessionId]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns.length, isSending]);

  // Send first greeting if no turns yet
  useEffect(() => {
    if (session && turns.length === 0 && !isSending) {
      sendMessage(`Hello! I'd like to practice ${LANGUAGE_NAMES[session.language]}. Let's talk about ${session.topic.value}.`);
    }
  }, [session?._id, turns.length]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || !sessionId || isSending) return;

    setMessage('');
    setIsSending(true);

    try {
      await Meteor.callAsync('ai.chat', sessionId, text.trim());
    } catch (err: any) {
      console.error('Chat error:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(message);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(message);
    }
  };

  const handleVoiceTranscription = (text: string) => {
    sendMessage(text);
  };

  const handlePlayAudio = useCallback(async (text: string) => {
    if (!session) return;
    try {
      const result = await Meteor.callAsync('ai.tts', text.substring(0, 500), session.language);
      const audioData = atob(result.audio);
      const audioArray = new Uint8Array(audioData.length);
      for (let i = 0; i < audioData.length; i++) {
        audioArray[i] = audioData.charCodeAt(i);
      }
      const blob = new Blob([audioArray], { type: `audio/${result.format}` });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.play();
      audio.onended = () => URL.revokeObjectURL(url);
    } catch (err) {
      console.error('TTS error:', err);
    }
  }, [session?.language]);

  const handleEndSession = async () => {
    if (!sessionId) return;
    try {
      await Meteor.callAsync('ai.scorecard', sessionId);
      navigate(`/scorecard/${sessionId}`);
    } catch (err) {
      console.error('Scorecard error:', err);
      // Still navigate even if scorecard fails
      await Meteor.callAsync('session.end', sessionId);
      navigate('/dashboard');
    }
  };

  if (isLoading || !session) {
    return (
      <Container className="py-5 text-center">
        <div className="spinner-border text-primary" />
      </Container>
    );
  }

  return (
    <div className="chat-container">
      {/* Chat Header */}
      <div className="chat-header d-flex align-items-center justify-content-between">
        <div>
          <h6 className="mb-0 fw-bold">
            {LANGUAGE_NAMES[session.language]} Tutor
          </h6>
          <small className="text-muted">
            {session.topic.value} &middot;{' '}
            <Badge bg="info" className="me-1">{session.level}</Badge>
            {session.goal.type}
          </small>
        </div>
        <div className="d-flex align-items-center gap-2">
          <Form.Check
            type="switch"
            id="voice-toggle"
            label="Voice"
            checked={voiceEnabled}
            onChange={(e) => {
              setVoiceEnabled(e.target.checked);
              Meteor.callAsync('session.setVoiceEnabled', sessionId, e.target.checked);
            }}
          />
          <Dropdown>
            <Dropdown.Toggle variant="outline-secondary" size="sm" id="session-menu">
              &#8943;
            </Dropdown.Toggle>
            <Dropdown.Menu align="end">
              <Dropdown.Item onClick={handleEndSession}>End Session & View Score</Dropdown.Item>
              <Dropdown.Item onClick={() => navigate('/dashboard')}>Back to Dashboard</Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {turns.map((turn) => (
          <MessageBubble
            key={turn._id}
            turn={turn}
            language={session.language}
            onPlayAudio={voiceEnabled ? handlePlayAudio : undefined}
          />
        ))}
        {isSending && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="chat-input-area">
        <Form onSubmit={handleSubmit} className="d-flex align-items-end gap-2">
          {voiceEnabled && (
            <VoiceRecorder
              language={session.language}
              onTranscription={handleVoiceTranscription}
              disabled={isSending}
            />
          )}
          <Form.Control
            as="textarea"
            rows={1}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Type in ${LANGUAGE_NAMES[session.language]} or English...`}
            disabled={isSending}
            style={{ resize: 'none', borderRadius: 20, paddingLeft: 16, paddingRight: 16 }}
          />
          <Button
            type="submit"
            variant="primary"
            disabled={!message.trim() || isSending}
            style={{ borderRadius: 20, paddingLeft: 20, paddingRight: 20 }}
          >
            {isSending ? '...' : 'Send'}
          </Button>
        </Form>
      </div>
    </div>
  );
};
