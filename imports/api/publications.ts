import { Meteor } from 'meteor/meteor';
import {
  LearnerProfilesCollection,
  TutoringSessionsCollection,
  SessionTurnsCollection,
} from './collections';

// Publish learner profiles for the current user
Meteor.publish('learnerProfiles', function () {
  if (!this.userId) {
    this.ready();
    return;
  }
  return LearnerProfilesCollection.find({ userId: this.userId });
});

// Publish sessions for current user (most recent first, limit 50)
Meteor.publish('sessions', function (language?: string) {
  if (!this.userId) {
    this.ready();
    return;
  }
  const query: any = { userId: this.userId };
  if (language) query.language = language;
  return TutoringSessionsCollection.find(query, {
    sort: { createdAt: -1 },
    limit: 50,
  });
});

// Publish the active session
Meteor.publish('activeSession', function (language?: string) {
  if (!this.userId) {
    this.ready();
    return;
  }
  const query: any = { userId: this.userId, status: 'active' };
  if (language) query.language = language;
  return TutoringSessionsCollection.find(query, { limit: 1 });
});

// Publish turns for a specific session
Meteor.publish('sessionTurns', function (sessionId: string) {
  if (!this.userId) {
    this.ready();
    return;
  }
  return SessionTurnsCollection.find(
    { sessionId, userId: this.userId },
    { sort: { timestamp: 1 } }
  );
});
