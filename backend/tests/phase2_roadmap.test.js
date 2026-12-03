import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { computeStagesFromNodes, generateDefaultStudyTimetable } from '../src/controllers/roadmap.controller.js';
import { computeCareerSimulation, evaluateEligibility } from '../src/controllers/career.controller.js';

test('computeStagesFromNodes returns empty array for empty nodes', () => {
  assert.deepEqual(computeStagesFromNodes([]), []);
  assert.deepEqual(computeStagesFromNodes(null), []);
});

test('computeStagesFromNodes sorts out-of-order nodes, normalizes completed progress, and preserves linked IDs', () => {
  const courseId = new mongoose.Types.ObjectId();
  const quizId = new mongoose.Types.ObjectId();
  const teacherId = new mongoose.Types.ObjectId();

  const nodes = [
    { title: 'NEET Mock Test 1', description: 'Full syllabus mock', status: 'pending', progress: 0, order: 4, category: 'practice' },
    { title: 'Class 11 Chemistry: Structure of Atom', description: 'Quantum numbers, orbitals', status: 'completed', progress: 0, order: 2, category: 'learning' },
    { title: 'Class 11 Physics: Mechanics', description: 'Laws of motion, gravitation', status: 'completed', progress: 100, order: 1, category: 'learning' },
    { title: 'Class 12 Physics: Electrostatics', description: 'Electric charges and fields', status: 'in_progress', progress: 50, order: 3, category: 'learning' },
  ];

  const existingStages = [
    {
      stageIndex: 1,
      subjects: [
        {
          name: 'Class 11 Physics',
          linkedLmsCourseIds: [courseId],
          linkedQuizIds: [quizId],
          recommendedTeacherProfileIds: [teacherId],
        },
      ],
    },
  ];

  const stages = computeStagesFromNodes(nodes, existingStages);
  assert.equal(stages.length, 2);
  assert.equal(stages[0].stageIndex, 1);
  assert.equal(stages[0].status, 'completed');
  assert.equal(stages[0].progress, 100);

  const physicsSubject = stages[0].subjects.find(s => s.name === 'Class 11 Physics');
  assert.ok(physicsSubject);
  assert.deepEqual(physicsSubject.linkedLmsCourseIds, [courseId]);
  assert.deepEqual(physicsSubject.linkedQuizIds, [quizId]);
  assert.deepEqual(physicsSubject.recommendedTeacherProfileIds, [teacherId]);

  assert.equal(stages[1].stageIndex, 2);
  assert.equal(stages[1].status, 'in_progress');
  assert.equal(stages[1].progress, 25);
});

test('generateDefaultStudyTimetable produces 7 days scaled to dailyStudyHours and stage subjects', () => {
  const timetable = generateDefaultStudyTimetable(6, 'en', [{ name: 'Physics' }, { name: 'Chemistry' }]);
  assert.equal(timetable.length, 7);
  assert.equal(timetable[0].day, 'Monday');
  const mondayTotalMin = timetable[0].slots.reduce((sum, s) => sum + s.durationMin, 0);
  assert.equal(mondayTotalMin, 360);
  assert.ok(timetable[0].slots.some(s => s.subject === 'Physics' || s.subject === 'Chemistry'));
  assert.equal(timetable[6].day, 'Sunday');
  assert.equal(timetable[6].slots[0].activityType, 'revision');
});

test('computeCareerSimulation handles 0% marks accurately and includes estimate disclaimer', () => {
  const sim = computeCareerSimulation({
    targetCareer: 'Software Engineer',
    marks: 0,
    budgetTier: 'low',
    budgetInr: 20000,
    hours: 4,
    usedDefaultMarks: false,
  });

  assert.equal(sim.inputsUsed.marksPercentage, 0);
  assert.equal(sim.inputsUsed.budgetInr, 20000);
  assert.equal(sim.isEstimate, true);
  assert.match(sim.disclaimer, /does not guarantee/i);
});

test('evaluateEligibility enforces PCB stream for MBBS, category relaxation, and avoids fabricating 0% on missing marks', () => {
  const mbbsMismatch = evaluateEligibility({
    courseName: 'MBBS',
    stream: 'PCM',
    marksPercentage: 92,
    category: 'General',
  });
  assert.equal(mbbsMismatch.isEligible, false);
  assert.match(mbbsMismatch.verdict, /PCB/i);

  const mbbsSc = evaluateEligibility({
    courseName: 'MBBS',
    stream: 'PCB',
    marksPercentage: 42,
    category: 'SC',
  });
  assert.equal(mbbsSc.isEligible, true);
  assert.equal(mbbsSc.minimumRequired, 40);

  const missingMarks = evaluateEligibility({
    courseName: 'B.Tech',
    stream: 'PCM',
    marksPercentage: null,
    category: 'General',
  });
  assert.equal(missingMarks.isEligible, null);
  assert.equal(missingMarks.status, 'insufficient_data');
  assert.equal(missingMarks.studentMarks, null);
  assert.deepEqual(missingMarks.missingFields, ['marksPercentage']);
});
