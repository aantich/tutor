import React from 'react';
import { Container, Row, Col, Card, Button, Badge } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useTracker } from 'meteor/react-meteor-data';
import { Meteor } from 'meteor/meteor';
import {
  LearnerProfilesCollection,
  TutoringSessionsCollection,
  LANGUAGE_NAMES,
  type LearnerLanguageProfile,
  type TargetLanguage,
} from '/imports/api/collections';

const LANGUAGE_FLAGS: Record<TargetLanguage, string> = {
  de: '\u{1F1E9}\u{1F1EA}',
  fr: '\u{1F1EB}\u{1F1F7}',
  es: '\u{1F1EA}\u{1F1F8}',
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const { profiles, recentSessions, isLoading } = useTracker(() => {
    const sub1 = Meteor.subscribe('learnerProfiles');
    const sub2 = Meteor.subscribe('sessions');

    return {
      profiles: LearnerProfilesCollection.find({}, { sort: { updatedAt: -1 } }).fetch(),
      recentSessions: TutoringSessionsCollection.find(
        { status: 'completed' },
        { sort: { createdAt: -1 }, limit: 5 }
      ).fetch(),
      isLoading: !sub1.ready() || !sub2.ready(),
    };
  });

  return (
    <Container className="py-4">
      <Row className="mb-4">
        <Col>
          <h3 className="fw-bold">Welcome back!</h3>
          <p className="text-muted">Continue learning or start a new session.</p>
        </Col>
        <Col xs="auto">
          <Button variant="primary" size="lg" onClick={() => navigate('/select-language')}>
            + New Session
          </Button>
        </Col>
      </Row>

      {/* Language Profiles */}
      {profiles.length > 0 && (
        <>
          <h5 className="fw-semibold mb-3">Your Languages</h5>
          <Row className="mb-4 g-3">
            {profiles.map((profile: LearnerLanguageProfile) => (
              <Col key={profile._id} md={4}>
                <Card className="h-100 border-0 shadow-sm">
                  <Card.Body>
                    <div className="d-flex align-items-center mb-2">
                      <span style={{ fontSize: '2rem' }} className="me-2">
                        {LANGUAGE_FLAGS[profile.language]}
                      </span>
                      <div>
                        <h6 className="mb-0 fw-bold">{LANGUAGE_NAMES[profile.language]}</h6>
                        <Badge bg={profile.interviewCompleted ? 'success' : 'warning'}>
                          {profile.currentLevel}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-muted small mb-3">
                      {profile.totalSessions} sessions &middot; {profile.streakDays} day streak
                    </div>
                    <Button
                      variant="outline-primary"
                      size="sm"
                      onClick={() => navigate(`/session-setup/${profile.language}`)}
                    >
                      Continue Learning
                    </Button>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </>
      )}

      {/* Empty state */}
      {!isLoading && profiles.length === 0 && (
        <Card className="border-0 shadow-sm text-center py-5">
          <Card.Body>
            <div style={{ fontSize: '4rem' }}>&#127891;</div>
            <h4 className="fw-bold mt-3">Start Your Journey</h4>
            <p className="text-muted mb-4">
              Choose a language and take a quick placement interview to get started.
            </p>
            <Button variant="primary" size="lg" onClick={() => navigate('/select-language')}>
              Choose a Language
            </Button>
          </Card.Body>
        </Card>
      )}

      {/* Recent Sessions */}
      {recentSessions.length > 0 && (
        <>
          <h5 className="fw-semibold mb-3 mt-4">Recent Sessions</h5>
          {recentSessions.map((session) => (
            <Card key={session._id} className="mb-2 border-0 shadow-sm">
              <Card.Body className="d-flex align-items-center justify-content-between py-2">
                <div>
                  <span className="me-2">{LANGUAGE_FLAGS[session.language]}</span>
                  <strong>{session.topic.value}</strong>
                  <span className="text-muted ms-2 small">
                    {session.level} &middot; {session.turnsCount} turns
                  </span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  {session.scorecard && (
                    <Badge bg="info">{session.scorecard.accuracyScore}%</Badge>
                  )}
                  <small className="text-muted">
                    {new Date(session.createdAt).toLocaleDateString()}
                  </small>
                  {session.scorecard && (
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => navigate(`/scorecard/${session._id}`)}
                    >
                      View
                    </Button>
                  )}
                </div>
              </Card.Body>
            </Card>
          ))}
        </>
      )}
    </Container>
  );
};
