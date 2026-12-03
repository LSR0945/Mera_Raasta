import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ESTIMATE_DISCLAIMER_TEXT,
  buildWizardPayload,
  validateWizardForm,
  formatCurrencyInr,
  formatMinutesLabel,
} from '../src/utils/phase2Helpers.js';

test('buildWizardPayload omits skipped optional fields without fabricating defaults', () => {
  const payload = buildWizardPayload({
    desiredCareer: 'Doctor',
    desiredCourse: '',
    targetExams: 'NEET-UG, AIIMS',
    district: '',
    state: '',
    willingToRelocate: null,
    budgetInr: '',
    dailyStudyHours: '',
    preferredLanguage: 'en',
    learningMode: 'hybrid',
    deviceAvailability: 'smartphone_only',
  });

  assert.equal(payload.desiredCareer, 'Doctor');
  assert.deepEqual(payload.targetExams, ['NEET-UG', 'AIIMS']);
  assert.equal('budgetInr' in payload, false);
  assert.equal('dailyStudyHours' in payload, false);
  assert.equal('willingToRelocate' in payload, false);
  assert.equal('district' in payload, false);
});

test('validateWizardForm validates required goal and numeric bounds', () => {
  assert.ok(validateWizardForm({ desiredCareer: '', desiredCourse: '' }));
  assert.ok(validateWizardForm({ desiredCareer: 'B.Tech', dailyStudyHours: 20 }));
  assert.ok(validateWizardForm({ desiredCareer: 'B.Tech', budgetInr: -100 }));
  assert.equal(validateWizardForm({ desiredCareer: 'B.Tech', dailyStudyHours: 4, budgetInr: 20000 }), null);
});

test('formatCurrencyInr and formatMinutesLabel handle null and valid values cleanly', () => {
  assert.equal(formatCurrencyInr(null), 'Not specified (optional)');
  assert.equal(formatCurrencyInr(undefined), 'Not specified (optional)');
  assert.equal(formatCurrencyInr(20000), '₹20,000');
  assert.equal(formatMinutesLabel(90), '1h 30m');
  assert.equal(formatMinutesLabel(60), '1h');
  assert.match(ESTIMATE_DISCLAIMER_TEXT, /not a guarantee/i);
});
