import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateProfileCompleteness } from '../src/controllers/profile.controller.js';

test('calculateProfileCompleteness returns 0 for null/empty profile', () => {
  assert.equal(calculateProfileCompleteness(null), 0);
  assert.equal(calculateProfileCompleteness({}), 0);
});

test('calculateProfileCompleteness awards points for education, board and marks', () => {
  const profile = {
    educationLevel: '12th',
    board: 'CBSE',
    tenthMarks: { percentage: 88, year: 2022, board: 'CBSE' },
  };
  const score = calculateProfileCompleteness(profile);
  assert.equal(score, 30);
});

test('calculateProfileCompleteness awards full points for 100% complete profile', () => {
  const fullProfile = {
    educationLevel: 'undergraduate',
    college: 'IIT Delhi',
    twelfthMarks: { percentage: 95 },
    location: { city: 'New Delhi', state: 'Delhi' },
    interests: ['Technology', 'AI'],
    skills: [{ name: 'Python', level: 'intermediate' }],
    studyHoursPerDay: 4,
    preferredLanguage: 'en',
    careerGoals: { dreamJob: 'AI Engineer', shortTerm: 'Learn React', longTerm: 'Lead AI Team' },
  };
  const score = calculateProfileCompleteness(fullProfile);
  assert.equal(score, 100);
});

test('calculateProfileCompleteness caps at 100', () => {
  const overProfile = {
    educationLevel: 'postgraduate',
    university: 'Delhi University',
    tenthMarks: { percentage: 90 },
    twelfthMarks: { percentage: 92 },
    academicHistory: [{ level: 'ug', scorePercentage: 85 }],
    location: { city: 'Delhi', state: 'Delhi', district: 'South' },
    interests: ['Data Science', 'ML', 'Cloud'],
    skills: [{ name: 'Python', level: 'advanced' }, { name: 'Go', level: 'intermediate' }],
    studyHoursPerDay: 6,
    learningModePreference: 'online',
    preferredLanguage: 'hi',
    careerGoals: { dreamJob: 'Data Scientist', shortTerm: 'Master Pandas', longTerm: 'VP of Data' },
  };
  const score = calculateProfileCompleteness(overProfile);
  assert.equal(score, 100);
});
