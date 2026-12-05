import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import { config } from '../src/config/env.js';
import { sanitizeInput } from '../src/middleware/sanitize.js';
import { errorHandler, notFound } from '../src/middleware/errorHandler.js';
import roadmapRoutes from '../src/routes/roadmap.routes.js';
import enrollmentRoutes from '../src/routes/enrollment.routes.js';

import User from '../src/models/User.js';
import Career from '../src/models/Career.js';
import StudentProfile from '../src/models/StudentProfile.js';
import Roadmap from '../src/models/Roadmap.js';
import Activity from '../src/models/Activity.js';
import TeacherProfile from '../src/models/TeacherProfile.js';
import TeacherAvailability from '../src/models/TeacherAvailability.js';
import TeacherSubjectWaitlist from '../src/models/TeacherSubjectWaitlist.js';

import { computeStagesFromNodes } from '../src/controllers/roadmap.controller.js';
import {
  buildSchoolClassRoadmapNodes,
  resolveSchoolSubjectsAndContext,
  subjectsMatch,
} from '../src/utils/schoolCurriculum.js';
import {
  DEMO_MARKER,
  DEMO_STUDENTS,
  DEMO_TEACHERS,
  seedDemoData,
} from '../scripts/seedDemoData.js';

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use(sanitizeInput);
  app.use('/api/v1', roadmapRoutes, enrollmentRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

function makeToken(userId) {
  return jwt.sign({ id: String(userId) }, config.jwtAccessSecret, { expiresIn: '15m' });
}

async function withServer(fn) {
  const app = createTestApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function reqJson(url, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, json };
}

test('Class 9-12 curriculum builder generates real subject names, syllabus topics, and never fabricates missing 11th/12th stream', () => {
  const class10Built = buildSchoolClassRoadmapNodes({
    classLevel: '10th',
    goal: 'Software Engineer',
  });
  const stages10 = computeStagesFromNodes(class10Built.nodes);
  assert.ok(stages10.length >= 2);
  const stage1SubjectNames = stages10[0].subjects.map((s) => s.name);
  assert.ok(stage1SubjectNames.includes('Mathematics'));
  assert.ok(stage1SubjectNames.includes('Science'));
  assert.ok(stage1SubjectNames.includes('Social Science'));
  assert.ok(stage1SubjectNames.includes('English'));
  assert.equal(stage1SubjectNames.some((n) => /^step\s*\d+/i.test(n)), false);

  const mathSub = stages10[0].subjects.find((s) => s.name === 'Mathematics');
  assert.ok(mathSub.topics.some((t) => /trigonometry|quadratic|real numbers/i.test(t)));
  assert.ok(mathSub.resources.length >= 1);

  // Missing stream & no subject-locked goal in Class 11 must NOT fabricate PCM/PCB
  const unknownStream11 = resolveSchoolSubjectsAndContext({
    classLevel: '11th',
    stream: '',
    focusSubjects: [],
    goal: 'IAS Officer',
  });
  assert.equal(unknownStream11.subjects.includes('Physics'), false);
  assert.equal(unknownStream11.subjects.includes('Biology'), false);
  assert.ok(unknownStream11.missingDataNotes.length > 0);

  // Explicit focusSubjects win for Stage 1
  const focused = resolveSchoolSubjectsAndContext({
    classLevel: '11th',
    stream: 'PCM',
    focusSubjects: ['Maths', 'Physics'],
    goal: 'JEE',
  });
  assert.deepEqual(focused.subjects, ['Mathematics', 'Physics']);
  assert.equal(subjectsMatch('Maths', 'Mathematics'), true);
});

test('seedDemoData enforces dev/test guard, idempotency, zero fake reviews, and preserves existing records', async () => {
  await assert.rejects(
    () => seedDemoData({ env: { NODE_ENV: 'production' } }),
    /production/i
  );

  const users = [
    { _id: new mongoose.Types.ObjectId(), email: 'realuser@example.com', role: 'student', name: 'Real User' },
  ];
  const studentProfiles = [];
  const teacherProfiles = [];
  const availabilities = [];
  const verifications = [];

  const mockModels = {
    env: { NODE_ENV: 'development' },
    UserModel: {
      findOne: async ({ email }) => users.find((u) => u.email === email) || null,
      create: async (doc) => {
        const created = { _id: new mongoose.Types.ObjectId(), ...doc };
        users.push(created);
        return created;
      },
    },
    StudentProfileModel: {
      findOne: async ({ user }) => studentProfiles.find((p) => String(p.user) === String(user)) || null,
      create: async (doc) => {
        const created = { _id: new mongoose.Types.ObjectId(), ...doc };
        studentProfiles.push(created);
        return created;
      },
    },
    TeacherProfileModel: {
      findOne: async ({ user }) => teacherProfiles.find((p) => String(p.user) === String(user)) || null,
      create: async (doc) => {
        const created = { _id: new mongoose.Types.ObjectId(), ...doc };
        teacherProfiles.push(created);
        return created;
      },
    },
    TeacherAvailabilityModel: {
      findOne: async ({ teacherProfile }) =>
        availabilities.find((a) => String(a.teacherProfile) === String(teacherProfile)) || null,
      create: async (doc) => {
        const created = { _id: new mongoose.Types.ObjectId(), ...doc };
        availabilities.push(created);
        return created;
      },
    },
    TeacherVerificationModel: {
      findOne: async ({ teacherProfile }) =>
        verifications.find((v) => String(v.teacherProfile) === String(teacherProfile)) || null,
      create: async (doc) => {
        const created = { _id: new mongoose.Types.ObjectId(), ...doc };
        verifications.push(created);
        return created;
      },
    },
  };

  const firstRun = await seedDemoData(mockModels);
  assert.equal(firstRun.studentsCreated, DEMO_STUDENTS.length);
  assert.equal(firstRun.teachersCreated, DEMO_TEACHERS.length);
  assert.ok(teacherProfiles.every((tp) => tp.isVerified === true && tp.reviewCount === 0 && tp.ratingAverage === 0));
  assert.ok(users.some((u) => u.email === 'realuser@example.com' && u.name === 'Real User'));
  assert.ok(users.filter((u) => u.email.endsWith('@meraraasta.test')).every((u) => u.bio.includes(DEMO_MARKER)));

  // Second run must be completely idempotent (0 new inserts)
  const secondRun = await seedDemoData(mockModels);
  assert.equal(secondRun.studentsCreated, 0);
  assert.equal(secondRun.teachersCreated, 0);
  assert.equal(secondRun.profilesCreated, 0);
  assert.equal(secondRun.studentsExisting, DEMO_STUDENTS.length);
  assert.equal(secondRun.teachersExisting, DEMO_TEACHERS.length);
});

test('End-to-end Class 10 Wizard roadmap feeds Stage Teachers & Booking with verified demo teachers and shortage waitlist', async (t) => {
  const studentId = new mongoose.Types.ObjectId();
  const studentToken = makeToken(studentId);
  let storedRoadmap = null;

  const seededTeacherProfiles = DEMO_TEACHERS.map((dt) => ({
    _id: new mongoose.Types.ObjectId(),
    user: new mongoose.Types.ObjectId(),
    ...dt.profile,
    isVerified: true,
    verificationStatus: 'verified',
    accountStatus: 'active',
    ratingAverage: 0,
    reviewCount: 0,
  }));

  const seededAvails = seededTeacherProfiles.map((tp, i) => ({
    _id: new mongoose.Types.ObjectId(),
    teacherProfile: tp._id,
    user: tp.user,
    isAcceptingStudents: true,
    weeklySlots: DEMO_TEACHERS[i].weeklySlots,
  }));

  t.mock.method(Activity, 'create', async () => ({}));
  t.mock.method(User, 'findById', async (id) =>
    String(id) === String(studentId) ? { _id: studentId, role: 'student', isActive: true, name: 'Class 10 Student' } : null
  );
  t.mock.method(StudentProfile, 'findOne', async () => ({
    user: studentId,
    educationLevel: '10th',
    board: 'CBSE',
    studyHoursPerDay: 4,
    preferredLanguage: 'en',
  }));
  t.mock.method(Career, 'findOne', async () => null);
  t.mock.method(Roadmap, 'findOneAndUpdate', async (_q, update) => {
    storedRoadmap = { _id: new mongoose.Types.ObjectId(), ...update.$set };
    return storedRoadmap;
  });
  t.mock.method(Roadmap, 'findOne', () => storedRoadmap);
  t.mock.method(TeacherProfile, 'find', async () => seededTeacherProfiles);
  t.mock.method(TeacherAvailability, 'find', async () => seededAvails);
  t.mock.method(TeacherSubjectWaitlist, 'find', async () => []);

  await withServer(async (baseUrl) => {
    const wiz = await reqJson(`${baseUrl}/roadmap/wizard`, {
      method: 'POST',
      token: studentToken,
      body: {
        educationLevel: '10th',
        desiredCareer: 'Software Engineer',
        dailyStudyHours: 4,
      },
    });
    assert.equal(wiz.status, 201);
    assert.ok(wiz.json.data.roadmap.stages[0].subjects.some((s) => s.name === 'Mathematics'));
    assert.ok(wiz.json.data.roadmap.stages[0].subjects.some((s) => s.name === 'Science'));

    const matchRes = await reqJson(`${baseUrl}/roadmap/recommended-teachers`, {
      token: studentToken,
    });
    assert.equal(matchRes.status, 200);
    assert.match(matchRes.json.data.disclaimer, /does not guarantee/i);

    const mathMatch = matchRes.json.data.subjectMatches.find((m) => m.subject === 'Mathematics');
    const scienceMatch = matchRes.json.data.subjectMatches.find((m) => m.subject === 'Science');
    const sstMatch = matchRes.json.data.subjectMatches.find((m) => m.subject === 'Social Science');

    assert.ok(mathMatch.teachers.length >= 1, 'Class 10 Mathematics should match seeded verified Math teacher');
    assert.ok(scienceMatch.teachers.length >= 1, 'Class 10 Science should match seeded verified Science teacher');
    assert.equal(sstMatch.teachers.length, 0, 'Unseeded Social Science should show shortage flow');
    assert.equal(sstMatch.shortageMessage, 'No verified teacher currently available for this subject');
    assert.equal(sstMatch.waitlistAvailable, true);
  });
});
