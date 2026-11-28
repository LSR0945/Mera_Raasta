import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStagesFromNodes, generateDefaultStudyTimetable } from '../src/controllers/roadmap.controller.js';

test('computeStagesFromNodes returns empty array for empty nodes', () => {
  assert.deepEqual(computeStagesFromNodes([]), []);
  assert.deepEqual(computeStagesFromNodes(null), []);
});

test('computeStagesFromNodes correctly groups nodes into stages and synchronizes status', () => {
  const nodes = [
    { title: 'Class 11 Physics: Mechanics', description: 'Laws of motion, gravitation', status: 'completed', progress: 100, order: 1, category: 'learning' },
    { title: 'Class 11 Chemistry: Structure of Atom', description: 'Quantum numbers, orbitals', status: 'completed', progress: 100, order: 2, category: 'learning' },
    { title: 'Class 12 Physics: Electrostatics', description: 'Electric charges and fields', status: 'in_progress', progress: 50, order: 3, category: 'learning' },
    { title: 'NEET Mock Test 1', description: 'Full syllabus mock', status: 'pending', progress: 0, order: 4, category: 'practice' },
  ];

  const stages = computeStagesFromNodes(nodes);
  assert.ok(stages.length > 0);
  assert.equal(stages[0].stageIndex, 1);
  assert.equal(stages[0].status, 'completed');
  assert.equal(stages[0].progress, 100);

  // Second stage has 50% and 0% -> avg 25%, in_progress
  assert.equal(stages[1].stageIndex, 2);
  assert.equal(stages[1].status, 'in_progress');
  assert.equal(stages[1].progress, 25);
  assert.ok(stages[0].subjects.length > 0);
});

test('generateDefaultStudyTimetable produces 7 days with valid slot structures', () => {
  const timetable = generateDefaultStudyTimetable(3, 'en');
  assert.equal(timetable.length, 7);
  assert.equal(timetable[0].day, 'Monday');
  assert.ok(timetable[0].slots.length >= 1);
  assert.ok(timetable[0].slots[0].durationMin > 0);
  assert.ok(timetable[0].slots[0].subject);
});
