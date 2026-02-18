import React, { useState, useEffect } from 'react';
import { Container, Card, Form, Button, ProgressBar, Spinner, Badge } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { LANGUAGE_NAMES, type TargetLanguage } from '/imports/api/collections';

interface QA {
  question: string;
  answer: string;
}

export const InterviewPage: React.FC = () => {
  const { language } = useParams<{ language: string }>();
  const navigate = useNavigate();
  const lang = language as TargetLanguage;

  const [currentQuestion, setCurrentQuestion] = useState('');
  const [userAnswer, setUserAnswer] = useState('');
  const [previousAnswers, setPreviousAnswers] = useState<QA[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ level: string; confidence: number; assessment: string } | null>(null);

  // Fetch first question on mount
  useEffect(() => {
    fetchNextQuestion(0, []);
  }, []);

  const fetchNextQuestion = async (index: number, answers: QA[]) => {
    setLoading(true);
    try {
      const response = await Meteor.callAsync('ai.interview', lang, index, answers);

      if (response.isComplete && response.inferredLevel) {
        // Interview done
        await Meteor.callAsync('interview.save', lang, answers, response.inferredLevel, response.confidence || 0.8);
        setResult({
          level: response.inferredLevel,
          confidence: response.confidence || 0.8,
          assessment: response.assessment || 'Assessment complete.',
        });
      } else if (response.nextQuestion) {
        setCurrentQuestion(response.nextQuestion);
      }
    } catch (err) {
      console.error('Interview error:', err);
      setCurrentQuestion('Let\'s start simple: How would you introduce yourself in ' + LANGUAGE_NAMES[lang] + '?');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userAnswer.trim()) return;

    setSubmitting(true);
    const newAnswers = [...previousAnswers, { question: currentQuestion, answer: userAnswer }];
    setPreviousAnswers(newAnswers);
    setUserAnswer('');
    setQuestionIndex((prev) => prev + 1);

    await fetchNextQuestion(questionIndex + 1, newAnswers);
    setSubmitting(false);
  };

  const maxQuestions = 7;
  const progress = (questionIndex / maxQuestions) * 100;

  if (result) {
    return (
      <Container className="py-5" style={{ maxWidth: 600 }}>
        <Card className="border-0 shadow-sm text-center">
          <Card.Body className="py-5">
            <div style={{ fontSize: '3rem' }}>&#127942;</div>
            <h3 className="fw-bold mt-3">Assessment Complete!</h3>
            <p className="text-muted mb-3">{result.assessment}</p>
            <div className="mb-4">
              <h1>
                <Badge bg="success" style={{ fontSize: '2.5rem' }}>{result.level}</Badge>
              </h1>
              <small className="text-muted">
                Confidence: {Math.round(result.confidence * 100)}%
              </small>
            </div>
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate(`/session-setup/${lang}`)}
            >
              Start Learning
            </Button>
          </Card.Body>
        </Card>
      </Container>
    );
  }

  return (
    <Container className="py-5" style={{ maxWidth: 600 }}>
      <div className="text-center mb-4">
        <h3 className="fw-bold">Level Assessment</h3>
        <p className="text-muted">
          Let's find out your {LANGUAGE_NAMES[lang]} level with a few questions.
        </p>
        <ProgressBar
          now={progress}
          variant="success"
          className="mb-3"
          style={{ height: 8 }}
        />
        <small className="text-muted">Question {questionIndex + 1} of ~{maxQuestions}</small>
      </div>

      {/* Previous Q&As */}
      {previousAnswers.map((qa, i) => (
        <Card key={i} className="mb-2 border-0 bg-light">
          <Card.Body className="py-2">
            <small className="fw-semibold text-primary">Q{i + 1}: {qa.question}</small>
            <div className="small text-muted">Your answer: {qa.answer}</div>
          </Card.Body>
        </Card>
      ))}

      {/* Current question */}
      <Card className="border-0 shadow-sm mt-3">
        <Card.Body>
          {loading ? (
            <div className="text-center py-3">
              <Spinner animation="border" variant="primary" size="sm" />
              <span className="ms-2">Preparing question...</span>
            </div>
          ) : (
            <>
              <p className="fw-medium mb-3">{currentQuestion}</p>
              <Form onSubmit={handleSubmit}>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  placeholder="Type your answer..."
                  disabled={submitting}
                  autoFocus
                />
                <div className="d-flex justify-content-between mt-3">
                  <Button variant="outline-secondary" onClick={() => navigate('/select-language')}>
                    Back
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={!userAnswer.trim() || submitting}
                  >
                    {submitting ? 'Submitting...' : 'Next'}
                  </Button>
                </div>
              </Form>
            </>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
};
