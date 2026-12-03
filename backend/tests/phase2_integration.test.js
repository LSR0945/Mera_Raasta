import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import { config } from '../src/config/env.js';
import { sanitizeInput } from '../src/middleware/sanitize.js';
import { errorHandler, notFound } from '../src/middleware/errorHandler.js';
import careerRoutes from '../src/routes/career.routes.js';
import roadmapRoutes from '../src/routes/roadmap.routes.js';
import profileRoutes from '../src/routes/profile.routes.js';

import User from '../src/models/User.js';
import Career from '../src/models/Career.js';
import StudentProfile from '../src/models/StudentProfile.js';
import Roadmap from '../src/models/Roadmap.js';
import NextBestAction from '../src/models/NextBestAction.js';
import Activity from '../src/models/Activity.js';

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use(sanitizeInput);
  app.use('/api/v1', careerRoutes, roadmapRoutes, profileRoutes);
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

test('Phase 2 Integration, Auth, Validation & Regression Suite', async (t) => {
  const studentId = new mongoose.Types.ObjectId();
  const parentId = new mongoose.Types.ObjectId();
  const otherStudentId = new mongoose.Types.ObjectId();
  const studentToken = makeToken(studentId);
  const parentToken = makeToken(parentId);

  let storedProfile = {
    user: studentId,
    educationLevel: '12th',
    stream: 'PCB',
    twelfthMarks: { percentage: 82, stream: 'PCB' },
    skills: [{ name: 'Biology', level: 'intermediate' }],
    interests: ['Medical'],
    budget: 'medium',
    studyHoursPerDay: 4,
    profileCompleteness: 80,
    onboardingCompleted: true,
    bookmarks: [],
    save: async function () { return this; },
  };
  let storedRoadmap = null;
  let storedNba = null;

  t.mock.method(Activity, 'create', async () => ({}));

  t.mock.method(User, 'findById', async (id) => {
    if (String(id) === String(studentId)) return { _id: studentId, role: 'student', isActive: true, name: 'Test Student' };
    if (String(id) === String(parentId)) return { _id: parentId, role: 'parent', isActive: true, name: 'Test Parent' };
    return null;
  });

  t.mock.method(StudentProfile, 'findOne', async () => storedProfile);

  t.mock.method(Career, 'find', () => {
    const data = [{ _id: new mongoose.Types.ObjectId(), title: 'Doctor', slug: 'doctor', isActive: true }];
    return {
      skip() { return this; },
      limit: async () => data,
    };
  });
  t.mock.method(Career, 'countDocuments', async () => 1);
  t.mock.method(Career, 'findOne', async () => null);
  t.mock.method(Career, 'findById', async () => null);

  t.mock.method(Roadmap, 'findOne', () => {
    const doc = storedRoadmap;
    if (!doc) {
      const nullRes = Promise.resolve(null);
      nullRes.populate = async () => null;
      return nullRes;
    }
    const p = Promise.resolve(doc);
    p.populate = async () => doc;
    return p;
  });

  t.mock.method(Roadmap, 'findOneAndUpdate', async (_q, update) => {
    const data = update.$set;
    const nodeDocs = (data.nodes || []).map((n) => ({ ...n, _id: n._id || new mongoose.Types.ObjectId() }));
    nodeDocs.id = (id) => nodeDocs.find((n) => String(n._id) === String(id));
    storedRoadmap = {
      _id: new mongoose.Types.ObjectId(),
      ...data,
      nodes: nodeDocs,
      save: async function () { return this; },
    };
    return storedRoadmap;
  });

  t.mock.method(Roadmap, 'updateOne', async (_q, update) => {
    if (storedRoadmap && update.$set) {
      Object.assign(storedRoadmap, update.$set);
    }
    return { acknowledged: true };
  });

  const deleteManyMock = t.mock.method(Roadmap, 'deleteMany', async () => ({ deletedCount: 0 }));

  t.mock.method(NextBestAction, 'findOne', async () => storedNba);
  t.mock.method(NextBestAction, 'create', async (doc) => {
    storedNba = {
      ...doc,
      save: async function () { return this; },
    };
    return storedNba;
  });

  await withServer(async (baseUrl) => {
    // 1. Auth enforcement: unauthenticated blocked with 401
    for (const [method, path, body] of [
      ['GET', '/roadmap'],
      ['POST', '/roadmap/wizard', { desiredCareer: 'Doctor' }],
      ['POST', '/careers/simulate', { targetCareerSlug: 'doctor' }],
      ['POST', '/careers/eligibility-check', { courseName: 'MBBS', marksPercentage: 80 }],
      ['GET', '/next-best-action'],
    ]) {
      const r = await reqJson(`${baseUrl}${path}`, { method, body });
      assert.equal(r.status, 401, `${method} ${path} should require auth`);
    }

    // 2. Role authorization: non-student (parent) gets 403 on student-only endpoints
    for (const [method, path, body] of [
      ['POST', '/roadmap/wizard', { desiredCareer: 'Doctor' }],
      ['POST', '/careers/simulate', { targetCareerSlug: 'doctor' }],
      ['POST', '/careers/eligibility-check', { courseName: 'MBBS', marksPercentage: 80 }],
      ['GET', '/next-best-action'],
    ]) {
      const r = await reqJson(`${baseUrl}${path}`, { method, token: parentToken, body });
      assert.equal(r.status, 403, `Parent calling ${method} ${path} must get 403`);
    }

    // 3. Student probing another studentId gets 403
    const probeSim = await reqJson(`${baseUrl}/careers/simulate`, {
      method: 'POST',
      token: studentToken,
      body: { studentId: String(otherStudentId), targetCareerSlug: 'doctor' },
    });
    assert.equal(probeSim.status, 403);

    // 4. Route ordering: GET /careers resolves getAllCareers, invalid ID returns 400
    const listCareers = await reqJson(`${baseUrl}/careers`);
    assert.equal(listCareers.status, 200);
    assert.equal(listCareers.json.data.careers.length, 1);

    const badCareerId = await reqJson(`${baseUrl}/careers/detail/not-an-object-id`);
    assert.equal(badCareerId.status, 400);

    // 5. Wizard validation & non-fabricated optional budget
    storedProfile.careerGoals = {};
    const emptyGoal = await reqJson(`${baseUrl}/roadmap/wizard`, {
      method: 'POST',
      token: studentToken,
      body: {},
    });
    assert.equal(emptyGoal.status, 400);

    const wizardRes = await reqJson(`${baseUrl}/roadmap/wizard`, {
      method: 'POST',
      token: studentToken,
      body: {
        desiredCareer: '<b>Doctor</b>',
        targetExams: 'NEET-UG, AIIMS',
        dailyStudyHours: 4,
      },
    });
    assert.equal(wizardRes.status, 201);
    const createdRoadmap = wizardRes.json.data.roadmap;
    assert.equal(createdRoadmap.title, 'Path to Doctor');
    assert.ok(createdRoadmap.stages.length >= 1);
    assert.equal(createdRoadmap.studyTimetable.length, 7);
    assert.equal(createdRoadmap.isEstimateDisclaimerShown, true);
    assert.match(createdRoadmap.disclaimer, /not a guarantee/i);
    assert.equal(createdRoadmap.planAlternatives.planA.estimatedCostInr, null);

    // 6. Node update validation must NOT delete roadmap
    const badNodeId = await reqJson(`${baseUrl}/roadmap/node/not-a-valid-id`, {
      method: 'PUT',
      token: studentToken,
      body: { status: 'completed' },
    });
    assert.equal(badNodeId.status, 400);
    assert.equal(deleteManyMock.mock.callCount(), 0);

    const firstNodeId = String(storedRoadmap.nodes[0]._id);
    const nodeUpdate = await reqJson(`${baseUrl}/roadmap/node/${firstNodeId}`, {
      method: 'PUT',
      token: studentToken,
      body: { status: 'completed' },
    });
    assert.equal(nodeUpdate.status, 200);
    assert.equal(nodeUpdate.json.data.roadmap.nodes[0].progress, 100);

    // 7. Non-destructive regenerate preserves completed progress
    const regenRes = await reqJson(`${baseUrl}/roadmap/regenerate`, {
      method: 'POST',
      token: studentToken,
      body: { dailyStudyHours: 5 },
    });
    assert.equal(regenRes.status, 200);
    assert.equal(regenRes.json.data.roadmap.nodes[0].status, 'completed');
    assert.equal(regenRes.json.data.roadmap.nodes[0].progress, 100);

    // 8. Lazy backfill on legacy roadmap without stages
    storedRoadmap.stages = [];
    const legacyGet = await reqJson(`${baseUrl}/roadmap`, { token: studentToken });
    assert.equal(legacyGet.status, 200);
    assert.ok(legacyGet.json.data.roadmap.stages.length > 0);

    // 9. NBA synthesis, invalid index rejection, and in_progress status
    const nbaGet = await reqJson(`${baseUrl}/next-best-action`, { token: studentToken });
    assert.equal(nbaGet.status, 200);
    assert.ok(nbaGet.json.data.nextBestAction.actions.length >= 2);

    const badNbaIndex = await reqJson(`${baseUrl}/next-best-action/1abc/status`, {
      method: 'PATCH',
      token: studentToken,
      body: { status: 'in_progress' },
    });
    assert.equal(badNbaIndex.status, 400);

    const goodNbaStatus = await reqJson(`${baseUrl}/next-best-action/0/status`, {
      method: 'PATCH',
      token: studentToken,
      body: { status: 'in_progress' },
    });
    assert.equal(goodNbaStatus.status, 200);
    assert.equal(goodNbaStatus.json.data.action.status, 'in_progress');

    // 10. Simulator & Eligibility endpoints
    const badSimMarks = await reqJson(`${baseUrl}/careers/simulate`, {
      method: 'POST',
      token: studentToken,
      body: { targetCareerSlug: 'doctor', hypotheticalMarks: 150 },
    });
    assert.equal(badSimMarks.status, 400);

    const goodSim = await reqJson(`${baseUrl}/careers/simulate`, {
      method: 'POST',
      token: studentToken,
      body: { targetCareerSlug: 'doctor', hypotheticalMarks: 85, hypotheticalBudget: 20000, dailyHours: 4 },
    });
    assert.equal(goodSim.status, 200);
    assert.equal(goodSim.json.data.simulation.inputsUsed.budgetTier, 'low');
    assert.equal(goodSim.json.data.simulation.isEstimate, true);

    const eligCheck = await reqJson(`${baseUrl}/careers/eligibility-check`, {
      method: 'POST',
      token: studentToken,
      body: { courseName: 'MBBS', stream: 'Commerce', marksPercentage: 90 },
    });
    assert.equal(eligCheck.status, 200);
    assert.equal(eligCheck.json.data.eligibility.isEligible, false);

    // 11. Phase 1 regression check: GET /profile & GET /profile/bookmarks
    const profRes = await reqJson(`${baseUrl}/profile`, { token: studentToken });
    assert.equal(profRes.status, 200);
    const bmRes = await reqJson(`${baseUrl}/profile/bookmarks`, { token: studentToken });
    assert.equal(bmRes.status, 200);
  });
});
