import React from 'react';
import { Container, Card, Row, Col, Badge, Button, ListGroup } from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import { useTracker } from 'meteor/react-meteor-data';
import { Meteor } from 'meteor/meteor';
import { TutoringSessionsCollection, LANGUAGE_NAMES } from '/imports/api/collections';

function ScoreCircle({ score, label }: { score: number; label: string }) {
  const tier = score >= 80 ? 'high' : score >= 50 ? 'medium' : 'low';
  return (
    <div className="text-center">
      <div className={`score-circle ${tier} mx-auto mb-2`}>
        {score}
      </div>
      <small className="text-muted fw-medium">{label}</small>
    </div>
  );
}

export const ScorecardPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const { session, isLoading } = useTracker(() => {
    const sub = Meteor.subscribe('sessions');
    return {
      session: TutoringSessionsCollection.findOne(sessionId),
      isLoading: !sub.ready(),
    };
  }, [sessionId]);

  if (isLoading) {
    return (
      <Container className="py-5 text-center">
        <div className="spinner-border text-primary" />
      </Container>
    );
  }

  if (!session || !session.scorecard) {
    return (
      <Container className="py-5 text-center">
        <h4>No scorecard available</h4>
        <Button variant="primary" onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </Button>
      </Container>
    );
  }

  const sc = session.scorecard;

  return (
    <Container className="py-4">
      <div className="scorecard">
        <Card className="border-0 shadow-sm">
          <Card.Body className="p-4">
            <div className="text-center mb-4">
              <h3 className="fw-bold">Session Complete!</h3>
              <p className="text-muted">
                {LANGUAGE_NAMES[session.language]} &middot; {session.topic.value} &middot;{' '}
                <Badge bg="info">{session.level}</Badge>
              </p>
            </div>

            {/* Scores */}
            <Row className="mb-4 g-3">
              <Col xs={6}>
                <ScoreCircle score={sc.accuracyScore} label="Accuracy" />
              </Col>
              <Col xs={6}>
                <ScoreCircle score={sc.fluencyScore} label="Fluency" />
              </Col>
            </Row>

            {/* Stats */}
            <Row className="mb-4 text-center g-2">
              <Col xs={4}>
                <div className="fw-bold fs-4">{sc.correctionsCount}</div>
                <small className="text-muted">Corrections</small>
              </Col>
              <Col xs={4}>
                <div className="fw-bold fs-4">{sc.exercisesCompleted}</div>
                <small className="text-muted">Exercises</small>
              </Col>
              <Col xs={4}>
                <div className="fw-bold fs-4">
                  {sc.exercisesCompleted > 0
                    ? Math.round((sc.exercisesCorrect / sc.exercisesCompleted) * 100)
                    : 0}%
                </div>
                <small className="text-muted">Correct</small>
              </Col>
            </Row>

            {/* Summary */}
            <Card className="bg-light border-0 mb-3">
              <Card.Body>
                <h6 className="fw-semibold">Summary</h6>
                <p className="mb-0">{sc.summary}</p>
              </Card.Body>
            </Card>

            {/* New Words */}
            {sc.newWordsLearned.length > 0 && (
              <div className="mb-3">
                <h6 className="fw-semibold">New Words Learned</h6>
                <div className="d-flex flex-wrap gap-1">
                  {sc.newWordsLearned.map((word, i) => (
                    <Badge key={i} bg="success" className="fw-normal">{word}</Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Grammar Points */}
            {sc.grammarPointsCovered.length > 0 && (
              <div className="mb-3">
                <h6 className="fw-semibold">Grammar Covered</h6>
                <div className="d-flex flex-wrap gap-1">
                  {sc.grammarPointsCovered.map((point, i) => (
                    <Badge key={i} bg="info" className="fw-normal">{point}</Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Level Recommendation */}
            {sc.levelRecommendation && sc.levelRecommendation !== session.level && (
              <Card className="bg-warning bg-opacity-10 border-warning mb-3">
                <Card.Body className="py-2">
                  <small className="fw-semibold">
                    Level suggestion: {session.level} &#8594; {sc.levelRecommendation}
                  </small>
                </Card.Body>
              </Card>
            )}

            {/* Next Steps */}
            {sc.nextSteps.length > 0 && (
              <div className="mb-4">
                <h6 className="fw-semibold">Next Steps</h6>
                <ListGroup variant="flush">
                  {sc.nextSteps.map((step, i) => (
                    <ListGroup.Item key={i} className="border-0 ps-0 py-1">
                      <small>&#10148; {step}</small>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              </div>
            )}

            {/* Actions */}
            <div className="d-flex gap-2 justify-content-center">
              <Button
                variant="primary"
                onClick={() => navigate(`/session-setup/${session.language}`)}
              >
                New Session
              </Button>
              <Button variant="outline-secondary" onClick={() => navigate('/dashboard')}>
                Dashboard
              </Button>
            </div>
          </Card.Body>
        </Card>
      </div>
    </Container>
  );
};
