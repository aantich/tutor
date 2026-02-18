import { Meteor } from 'meteor/meteor';
import { initializeAI } from '/imports/api/ai-service';
import '/imports/api/methods';
import '/imports/api/ai-methods';
import '/imports/api/publications';

Meteor.startup(async () => {
  // Initialize AI connectors
  initializeAI();

  console.log('[Tutor] Server started.');
});
