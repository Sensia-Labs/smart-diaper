// ---------------------------------------------------------------------------
// REST routes.
//
// Authentication: sign-in returns a random session token. Every other route
// requires `Authorization: Bearer <token>`; the server looks the token up and
// takes the caller's identity (staff, parent or admin) from it. User IDs sent
// in the request body or query are ignored.
// ---------------------------------------------------------------------------
import { Router } from 'express';
import { HttpError } from './store.js';
import { rateLimit, assertNotLocked, recordFailure, clearFailures } from './security.js';

/** Express 4 does not catch rejected promises; forward them to the error handler. */
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const bearer = (req) => {
  const h = String(req.headers.authorization ?? '');
  return h.startsWith('Bearer ') ? h.slice(7).trim() : '';
};

/** `ipLimits: false` where the caller's address is unknown (Neon Functions). */
export function createApiRouter(store, { ipLimits = true } = {}) {
  const router = Router();

  /** Only lets the request through with a valid session of the given kind. */
  const requireAuth = (kind) => wrap(async (req, _res, next) => {
    const session = await store.resolveSession(bearer(req));
    if (!session) throw new HttpError(401, 'Sign in required.');
    if (session.kind !== kind) throw new HttpError(403, 'This account cannot do that.');
    req.auth = session;
    next();
  });
  const staff = requireAuth('staff');
  /** Patient data: a staff session is not enough, an admin must have verified the account. Checked on every request. */
  const verifiedStaff = [staff, (req, _res, next) => next(
    req.auth.verified ? undefined : new HttpError(403, 'Your account must be verified by an administrator first.'),
  )];
  const parent = requireAuth('parent');
  const admin = requireAuth('admin');

  // 20 sign-in / sign-up requests per IP per 15 minutes, on top of the per-account lockout.
  const authLimit = ipLimits ? rateLimit({ name: 'auth', max: 20, windowMs: 15 * 60 * 1000 }) : (_req, _res, next) => next();
  // General ceiling for everything else.
  if (ipLimits) router.use(rateLimit({ name: 'api', max: 600, windowMs: 60 * 1000 }));

  router.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'cini-smart-diaper' });
  });

  // ---- Auth -----------------------------------------------------------------
  /** Shared sign-in flow: lockout check, password check, failure count, new session. */
  async function signIn(kind, identifier, check) {
    assertNotLocked(kind, identifier);
    const user = await check();
    if (!user) {
      recordFailure(kind, identifier);
      return null;
    }
    clearFailures(kind, identifier);
    return { user, token: await store.createSession(kind, user.id) };
  }

  router.post('/auth/staff/sign-in', authLimit, wrap(async (req, res) => {
    const { identifier, email, password } = req.body ?? {};
    const id = identifier ?? email;
    const out = await signIn('staff', id, () => store.signInStaff(id, password));
    if (!out) return res.status(401).json({ error: 'Invalid email/phone or password.' });
    res.json({ user: out.user, token: out.token });
  }));

  router.post('/auth/staff/sign-up', authLimit, wrap(async (req, res) => {
    const { name, email, phone, role, password } = req.body ?? {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }
    const user = await store.signUpStaff({ name, email, phone, role, password });
    res.status(201).json({ user, token: await store.createSession('staff', user.id) });
  }));

  router.post('/auth/admin/sign-in', authLimit, wrap(async (req, res) => {
    const { email, password } = req.body ?? {};
    const out = await signIn('admin', email, () => store.signInAdmin(email, password));
    if (!out) return res.status(401).json({ error: 'Invalid email or password.' });
    res.json({ admin: out.user, token: out.token });
  }));

  router.post('/auth/parent/sign-up', authLimit, wrap(async (req, res) => {
    const { name, email, password } = req.body ?? {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }
    const account = await store.signUpParent({ name, email, password });
    res.status(201).json({ account, token: await store.createSession('parent', account.id) });
  }));

  router.post('/auth/parent/sign-in', authLimit, wrap(async (req, res) => {
    const { email, password } = req.body ?? {};
    const out = await signIn('parent', email, () => store.signInParent(email, password));
    if (!out) return res.status(401).json({ error: 'Invalid email or password.' });
    res.json({ account: out.user, token: out.token });
  }));

  router.post('/auth/sign-out', wrap(async (req, res) => {
    const token = bearer(req);
    if (token) await store.deleteSession(token);
    res.json({ ok: true });
  }));

  // ---- Admin ------------------------------------------------------------------
  router.get('/admin/overview', admin, wrap(async (req, res) => {
    res.json(await store.adminOverview(req.auth.userId));
  }));
  router.put('/admin/parents/:id/verified', admin, wrap(async (req, res) => {
    res.json(await store.adminSetParentVerified(req.auth.userId, req.params.id, req.body?.verified === true));
  }));
  router.get('/admin/me', admin, wrap(async (req, res) => {
    res.json(await store.adminProfile(req.auth.userId));
  }));
  router.put('/admin/me', admin, wrap(async (req, res) => {
    const { name, location } = req.body ?? {};
    res.json(await store.adminUpdateProfile(req.auth.userId, { name, location }));
  }));
  router.get('/admin/stats', admin, wrap(async (req, res) => {
    res.json(await store.adminStats(req.auth.userId, { days: req.query.days, timeZone: req.query.tz }));
  }));
  // Staff open their own accounts; the admin only answers their verification requests.
  router.put('/admin/staff/:id/verification', admin, wrap(async (req, res) => {
    const { action, reason } = req.body ?? {};
    res.json(await store.adminSetStaffVerification(req.auth.userId, req.params.id, { action, reason }));
  }));
  router.put('/admin/staff/:id/babies', admin, wrap(async (req, res) => {
    res.json(await store.adminSetStaffBabies(req.auth.userId, req.params.id, req.body?.babyIds));
  }));
  router.delete('/admin/staff/:id', admin, wrap(async (req, res) => {
    res.json(await store.adminDeleteStaff(req.auth.userId, req.params.id));
  }));

  // ---- Scoped bootstraps -----------------------------------------------------
  router.get('/staff/bootstrap', staff, wrap(async (req, res) => {
    const data = await store.staffBootstrap(req.auth.userId);
    if (!data.user) return res.status(401).json({ error: 'Staff account not found.' });
    res.json(data);
  }));

  router.get('/parent/bootstrap', parent, wrap(async (req, res) => {
    const data = await store.parentBootstrap(req.auth.userId);
    if (!data.account) return res.status(401).json({ error: 'Account not found.' });
    res.json(data);
  }));

  // ---- Staff mutations --------------------------------------------------------
  router.post('/staff/verification', staff, wrap(async (req, res) => {
    const { role, professionalId, department, message } = req.body ?? {};
    res.status(201).json({ user: await store.requestStaffVerification(req.auth.userId, { role, professionalId, department, message }) });
  }));
  router.post('/staff/babies', verifiedStaff, wrap(async (req, res) => {
    const { id, weeks, days } = req.body ?? {};
    res.status(201).json(await store.createNicuBaby(req.auth.userId, { id, weeks, days }));
  }));
  router.put('/staff/babies/:id/team/:staffId', verifiedStaff, wrap(async (req, res) => {
    res.json(await store.addToCareTeam(req.auth.userId, req.params.id, req.params.staffId));
  }));
  router.delete('/staff/babies/:id/team/:staffId', verifiedStaff, wrap(async (req, res) => {
    res.json(await store.removeFromCareTeam(req.auth.userId, req.params.id, req.params.staffId));
  }));

  router.post('/alerts/:id/acknowledge', verifiedStaff, wrap(async (req, res) => {
    const alert = await store.acknowledgeAlert(req.params.id, req.auth.name, req.auth.userId);
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    res.json({ alert });
  }));

  router.post('/care-records', verifiedStaff, wrap(async (req, res) => {
    const b = req.body ?? {};
    const record = await store.saveCareRecord({
      staffId: req.auth.userId,
      babyId: b.babyId,
      diaperChanged: Boolean(b.diaperChanged),
      diaperChecked: Boolean(b.diaperChecked),
      skinInspected: Boolean(b.skinInspected),
      savedBy: req.auth.name,
    });
    res.status(201).json({ record });
  }));

  router.post('/devices/pair', verifiedStaff, wrap(async (req, res) => {
    const b = req.body ?? {};
    await store.pairOrSwapSensor({
      staffId: req.auth.userId,
      babyId: b.babyId,
      deviceType: b.deviceType,
      newSensorId: b.newSensorId,
    });
    res.json({ ok: true });
  }));

  router.post('/devices/unpair', verifiedStaff, wrap(async (req, res) => {
    const { babyId, deviceType } = req.body ?? {};
    res.json(await store.unpairSensor({ staffId: req.auth.userId, babyId, deviceType }));
  }));
  router.post('/devices/readings', verifiedStaff, wrap(async (req, res) => {
    const { babyId, sensorId, moisturePct, batteryPct, rssi, simulated } = req.body ?? {};
    res.json({ device: await store.saveReading({ staffId: req.auth.userId, babyId, sensorId, moisturePct, batteryPct, rssi, simulated: simulated === true }) });
  }));
  router.post('/devices/disconnected', verifiedStaff, wrap(async (req, res) => {
    const { babyId, lost } = req.body ?? {};
    res.json(await store.sensorDisconnected({ staffId: req.auth.userId, babyId, lost: lost === true }));
  }));

  // ---- Parent mutations --------------------------------------------------------
  router.post('/parent/babies', parent, wrap(async (req, res) => {
    const { name, birthDateLabel } = req.body ?? {};
    if (!String(name ?? '').trim()) return res.status(400).json({ error: 'name is required.' });
    const baby = await store.createParentBaby({ accountId: req.auth.userId, name, birthDateLabel });
    res.status(201).json({ baby });
  }));

  router.put('/parent/babies/:babyId/sensor', parent, wrap(async (req, res) => {
    const { connected, sensorId } = req.body ?? {};
    const baby = await store.setParentSensor({ accountId: req.auth.userId, babyId: req.params.babyId, connected: !!connected, sensorId });
    res.json({ baby });
  }));

  router.post('/parent/diaper-logs', parent, wrap(async (req, res) => {
    const b = req.body ?? {};
    const entry = await store.logDiaperChange({
      accountId: req.auth.userId,
      babyId: b.babyId,
      type: b.type,
      timeLabel: b.timeLabel,
      skinChecked: Boolean(b.skinChecked),
      notes: b.notes,
    });
    res.status(201).json({ entry });
  }));

  router.post('/parent/feed-sleep', parent, wrap(async (req, res) => {
    const b = req.body ?? {};
    const entry = await store.logFeedOrSleep({
      accountId: req.auth.userId,
      babyId: b.babyId,
      kind: b.kind,
      detail: b.detail,
      amountMl: Number(b.amountMl) || undefined,
      timeLabel: b.timeLabel,
    });
    res.status(201).json({ entry });
  }));

  router.post('/parent/notifications/read', parent, wrap(async (req, res) => {
    await store.markNotificationRead(req.body?.id ?? null, req.auth.userId);
    res.json({ ok: true });
  }));

  router.put('/parent/account', parent, wrap(async (req, res) => {
    const { name, email, phone, sharedCaregivers } = req.body ?? {};
    const account = await store.updateParentAccount(req.auth.userId, { name, email, phone, sharedCaregivers });
    res.json({ account });
  }));

  // ---- Errors -----------------------------------------------------------------
  // eslint-disable-next-line no-unused-vars
  router.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body.' });
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
    if (err?.code === '23503') return res.status(404).json({ error: 'Referenced record does not exist.' });
    console.error('[api] unexpected error:', err?.message ?? err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  return router;
}
