import React, { useState } from 'react';
import { Container, Row, Col, Form, Button } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { LANGUAGE_NAMES, type TargetLanguage, type SessionTopic, type SessionGoal } from '/imports/api/collections';

const PRESET_TOPICS = [
  { value: 'Daily conversation', category: 'General', icon: '&#128172;' },
  { value: 'Travel & directions', category: 'Travel', icon: '&#9992;&#65039;' },
  { value: 'Food & restaurants', category: 'Food', icon: '&#127869;' },
  { value: 'Shopping & money', category: 'Shopping', icon: '&#128722;' },
  { value: 'Work & career', category: 'Business', icon: '&#128188;' },
  { value: 'Health & body', category: 'Health', icon: '&#127973;' },
  { value: 'Hobbies & sports', category: 'Leisure', icon: '&#9917;' },
  { value: 'Culture & history', category: 'Culture', icon: '&#127979;' },
];

const GOAL_TYPES: Array<{ type: SessionGoal['type']; label: string; description: string; icon: string }> = [
  { type: 'conversation', label: 'Conversation', description: 'Practice speaking naturally', icon: '&#128488;&#65039;' },
  { type: 'grammar', label: 'Grammar Focus', description: 'Work on grammar rules', icon: '&#128214;' },
  { type: 'vocabulary', label: 'Vocabulary', description: 'Learn new words & phrases', icon: '&#128466;&#65039;' },
  { type: 'mixed', label: 'Mixed Practice', description: 'A bit of everything', icon: '&#127922;' },
];

export const SessionSetupPage: React.FC = () => {
  const { language } = useParams<{ language: string }>();
  const navigate = useNavigate();
  const lang = language as TargetLanguage;

  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [customTopic, setCustomTopic] = useState('');
  const [isCustom, setIsCustom] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<SessionGoal['type'] | null>(null);
  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    if (!selectedGoal) return;

    const topicValue = isCustom ? customTopic : selectedTopic;
    if (!topicValue) return;

    setLoading(true);
    try {
      const topic: SessionTopic = {
        type: isCustom ? 'custom' : 'preset',
        value: topicValue,
      };

      const goalObj = GOAL_TYPES.find((g) => g.type === selectedGoal)!;
      const goal: SessionGoal = {
        type: selectedGoal,
        description: goalObj.description,
      };

      const sessionId = await Meteor.callAsync('session.create', lang, topic, goal);
      navigate(`/tutor/${sessionId}`);
    } catch (err) {
      console.error('Error creating session:', err);
    } finally {
      setLoading(false);
    }
  };

  const canStart = selectedGoal && (isCustom ? customTopic.trim() : selectedTopic);

  return (
    <Container className="py-4" style={{ maxWidth: 800 }}>
      <div className="text-center mb-4">
        <h3 className="fw-bold">Set Up Your Session</h3>
        <p className="text-muted">{LANGUAGE_NAMES[lang]} practice</p>
      </div>

      {/* Topic Selection */}
      <h5 className="fw-semibold mb-3">Choose a Topic</h5>
      <Row className="g-2 mb-3">
        {PRESET_TOPICS.map((topic) => (
          <Col key={topic.value} xs={6} md={3}>
            <div
              className={`topic-card card ${selectedTopic === topic.value && !isCustom ? 'selected' : ''}`}
              onClick={() => { setSelectedTopic(topic.value); setIsCustom(false); }}
            >
              <span dangerouslySetInnerHTML={{ __html: topic.icon }} style={{ fontSize: '1.5rem' }} />
              <div className="small fw-medium mt-1">{topic.value}</div>
            </div>
          </Col>
        ))}
      </Row>

      <div className="mb-4">
        <Form.Check
          type="checkbox"
          label="Use a custom topic"
          checked={isCustom}
          onChange={(e) => setIsCustom(e.target.checked)}
          className="mb-2"
        />
        {isCustom && (
          <Form.Control
            placeholder="e.g., Planning a birthday party, Talking to a mechanic..."
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            maxLength={100}
          />
        )}
      </div>

      {/* Goal Selection */}
      <h5 className="fw-semibold mb-3">Session Goal</h5>
      <Row className="g-2 mb-4">
        {GOAL_TYPES.map((goal) => (
          <Col key={goal.type} xs={6} md={3}>
            <div
              className={`topic-card card ${selectedGoal === goal.type ? 'selected' : ''}`}
              onClick={() => setSelectedGoal(goal.type)}
            >
              <span dangerouslySetInnerHTML={{ __html: goal.icon }} style={{ fontSize: '1.5rem' }} />
              <div className="small fw-bold mt-1">{goal.label}</div>
              <div style={{ fontSize: '0.7rem' }} className="text-muted">{goal.description}</div>
            </div>
          </Col>
        ))}
      </Row>

      {/* Start button */}
      <div className="text-center">
        <Button
          variant="primary"
          size="lg"
          disabled={!canStart || loading}
          onClick={handleStart}
          className="px-5"
        >
          {loading ? 'Starting...' : 'Start Session'}
        </Button>
      </div>
    </Container>
  );
};
