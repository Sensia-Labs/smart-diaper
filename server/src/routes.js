// ---------------------------------------------------------------------------
// REST routes. All data is scoped to the calling staff member / parent.
//
// NOTE: callers identify themselves with staffId / accountId in the request.
// That is NOT authentication — anyone who knows an id can act as that user.
// Before real patient data is stored, replace this with signed session
// tokens (see the project report, "What is missing").
// ---------------------------------------------------------------------------
import { Router } from 'express';
import { HttpError } from './store.js';

/** Express 4 does not catch rejected promises; forward them to the error handler. */
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function createApiRouter(store) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true, storage: 'postgres', service: 'cini-smart-diaper' });
  });

  // ---- Auth -----------------------------------------------------------------
  router.post('/auth/staff/sign-in', wrap(async (req, res) => {
    const { identifier, email, password } = req.body ?? {};
    const user = await store.signInStaff(identifier ?? email, password);
    if (!user) return res.status(401).json({ error: 'Invalid email/phone or password.' });
    res.json({ user });
  }));

  router.post('/auth/admin/sign-in', wrap(async (req, res) => {
    const { email, password } = req.body ?? {};
    const admin = await store.signInAdmin(email, password);
    if (!admin) return res.status(401).json({ error: 'Invalid email or password.' });
    res.json({ admin });
  }));

  // ---- Admin ------------------------------------------------------------------
  router.get('/admin/overview', wrap(async (req, res) => {
    res.json(await store.adminOverview(req.query.adminId));
  }));
  router.post('/admin/staff', wrap(async (req, res) => {
    const { adminId, ...input } = req.body ?? {};
    res.status(201).json(await store.adminCreateStaff(adminId, input));
  }));
  router.put('/admin/staff/:id/babies', wrap(async (req, res) => {
    const { adminId, babyIds } = req.body ?? {};
    res.json(await store.adminSetStaffBabies(adminId, req.params.id, babyIds));
  }));
  router.delete('/admin/staff/:id', wrap(async (req, res) => {
    res.json(await store.adminDeleteStaff(req.query.adminId, req.params.id));
  }));
  router.post('/admin/babies', wrap(async (req, res) => {
    const { adminId, ...input } = req.body ?? {};
    res.status(201).json(await store.adminCreateBaby(adminId, input));
  }));

  router.post('/auth/parent/sign-up', wrap(async (req, res) => {
    const { name, email, password } = req.body ?? {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
    const account = await store.signUpParent({ name, email, password });
    res.status(201).json({ account });
  }));

  router.post('/auth/parent/sign-in', wrap(async (req, res) => {
    const { email, password } = req.body ?? {};
    const account = await store.signInParent(email, password);
    if (!account) return res.status(401).json({ error: 'Invalid email or password.' });
    res.json({ account });
  }));

  // ---- Scoped bootstraps -----------------------------------------------------
  router.get('/staff/bootstrap', wrap(async (req, res) => {
    const staffId = String(req.query.staffId ?? '');
    if (!staffId) return res.status(401).json({ error: 'staffId is required.' });
    const data = await store.staffBootstrap(staffId);
    if (!data.user) return res.status(401).json({ error: 'Staff account not found.' });
    res.json(data);
  }));

  router.get('/parent/bootstrap', wrap(async (req, res) => {
    const accountId = String(req.query.accountId ?? '');
    if (!accountId) return res.status(401).json({ error: 'accountId is required.' });
    const data = await store.parentBootstrap(accountId);
    if (!data.account) return res.status(401).json({ error: 'Account not found.' });
    res.json(data);
  }));

  // ---- Staff mutations --------------------------------------------------------
  router.post('/alerts/:id/acknowledge', wrap(async (req, res) => {
    const alert = await store.acknowledgeAlert(req.params.id, req.body?.by, req.body?.staffId);
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    res.json({ alert });
  }));

  router.post('/care-records', wrap(async (req, res) => {
    const b = req.body ?? {};
    const record = await store.saveCareRecord({
      staffId: b.staffId,
      babyId: b.babyId,
      diaperChanged: Boolean(b.diaperChanged),
      diaperChecked: Boolean(b.diaperChecked),
      skinInspected: Boolean(b.skinInspected),
      savedBy: b.savedBy,
    });
    res.status(201).json({ record });
  }));

  router.post('/devices/pair', wrap(async (req, res) => {
    const b = req.body ?? {};
    await store.pairOrSwapSensor({
      staffId: b.staffId,
      babyId: b.babyId,
      deviceType: b.deviceType,
      newSensorId: b.newSensorId,
    });
    res.json({ ok: true });
  }));

  // ---- Parent mutations --------------------------------------------------------
  router.post('/parent/babies', wrap(async (req, res) => {
    const { accountId, name, birthDateLabel } = req.body ?? {};
    if (!accountId || !String(name ?? '').trim()) {
      return res.status(400).json({ error: 'accountId and name are required.' });
    }
    const baby = await store.createParentBaby({ accountId, name, birthDateLabel });
    res.status(201).json({ baby });
  }));

  router.put('/parent/babies/:babyId/sensor', wrap(async (req, res) => {
    const { accountId, connected, sensorId } = req.body ?? {};
    if (!accountId) return res.status(400).json({ error: 'accountId is required.' });
    const baby = await store.setParentSensor({ accountId, babyId: req.params.babyId, connected: !!connected, sensorId });
    res.json({ baby });
  }));

  router.post('/parent/diaper-logs', wrap(async (req, res) => {
    const b = req.body ?? {};
    const entry = await store.logDiaperChange({
      accountId: b.accountId,
      babyId: b.babyId,
      type: b.type,
      timeLabel: b.timeLabel,
      skinChecked: Boolean(b.skinChecked),
      notes: b.notes,
    });
    res.status(201).json({ entry });
  }));

  router.post('/parent/feed-sleep', wrap(async (req, res) => {
    const b = req.body ?? {};
    const entry = await store.logFeedOrSleep({
      accountId: b.accountId,
      babyId: b.babyId,
      kind: b.kind,
      detail: b.detail,
      amountMl: Number(b.amountMl) || undefined,
      timeLabel: b.timeLabel,
    });
    res.status(201).json({ entry });
  }));

  router.post('/parent/notifications/read', wrap(async (req, res) => {
    await store.markNotificationRead(req.body?.id ?? null, req.body?.accountId);
    res.json({ ok: true });
  }));

  router.put('/parent/account', wrap(async (req, res) => {
    const { accountId, ...updates } = req.body ?? {};
    if (!accountId) return res.status(400).json({ error: 'accountId is required.' });
    const account = await store.updateParentAccount(accountId, updates);
    res.json({ account });
  }));

  // ---- Errors -----------------------------------------------------------------
  // eslint-disable-next-line no-unused-vars
  router.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body.' });
    if (err?.code === '23503') return res.status(404).json({ error: 'Referenced record does not exist.' });
    console.error('[api] unexpected error:', err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  return router;
}
