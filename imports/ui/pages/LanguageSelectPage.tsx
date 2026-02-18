import React, { useState } from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import { LearnerProfilesCollection, type TargetLanguage, LANGUAGE_NAMES } from '/imports/api/collections';

const LANGUAGES: Array<{ code: TargetLanguage; flag: string; tagline: string }> = [
  { code: 'de', flag: '\u{1F1E9}\u{1F1EA}', tagline: 'The language of engineering and philosophy' },
  { code: 'fr', flag: '\u{1F1EB}\u{1F1F7}', tagline: 'The language of art and diplomacy' },
  { code: 'es', flag: '\u{1F1EA}\u{1F1F8}', tagline: 'Spoken by 500M+ people worldwide' },
];

export const LanguageSelectPage: React.FC = () => {
  const [selected, setSelected] = useState<TargetLanguage | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const profiles = useTracker(() => {
    Meteor.subscribe('learnerProfiles');
    return LearnerProfilesCollection.find().fetch();
  });

  const handleContinue = async () => {
    if (!selected) return;
    setLoading(true);

    try {
      await Meteor.callAsync('learnerProfile.create', selected);

      const existingProfile = profiles.find((p) => p.language === selected);
      if (existingProfile?.interviewCompleted) {
        navigate(`/session-setup/${selected}`);
      } else {
        navigate(`/interview/${selected}`);
      }
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-5">
      <div className="text-center mb-5">
        <h2 className="fw-bold">Choose Your Language</h2>
        <p className="text-muted">Which language would you like to practice today?</p>
      </div>

      <Row className="justify-content-center g-4 mb-4" style={{ maxWidth: 800, margin: '0 auto' }}>
        {LANGUAGES.map((lang) => {
          const profile = profiles.find((p) => p.language === lang.code);
          return (
            <Col key={lang.code} md={4}>
              <Card
                className={`language-card text-center h-100 ${selected === lang.code ? 'selected' : ''}`}
                onClick={() => setSelected(lang.code)}
              >
                <Card.Body className="py-4">
                  <div className="language-flag">{lang.flag}</div>
                  <h5 className="fw-bold mb-1">{LANGUAGE_NAMES[lang.code]}</h5>
                  <small className="text-muted">{lang.tagline}</small>
                  {profile && (
                    <div className="mt-2">
                      <span className="badge bg-success">{profile.currentLevel}</span>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          );
        })}
      </Row>

      <div className="text-center">
        <Button
          variant="primary"
          size="lg"
          disabled={!selected || loading}
          onClick={handleContinue}
        >
          {loading ? 'Setting up...' : 'Continue'}
        </Button>
      </div>
    </Container>
  );
};
