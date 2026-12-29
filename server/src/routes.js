// ---------------------------------------------------------------------------
// REST routes. All data is scoped to the calling staff member / parent.
//
// Sign-in returns a signed token, sent back as "Authorization: Bearer …".
// The caller's identity comes only from that token: ids in the query or body
// are ignored.
// ---------------------------------------------------------------------------
import { Router } from 'express';
import { HttpError } from './store.js';

/** Express 4 does not catch rejected promises; forward them to the error handler. */
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Blocks an account's sign-in after too many wrong passwords in a row. */
function createAttemptLimiter({ max = 10, windowMs = 15 * 60 * 1000 } = {}) {
  const failures = new Map();
  const live = (key) => {
    const entry = failures.get(key);
    if (entry && entry.until <= Date.now()) { failures.delete(key); return undefined; }
    return entry;
  };
  return {
    check(key) {
      if ((live(key)?.count ?? 0) >= max) throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.');
    },
    fail(key) {
      if (failures.size > 5000) for (const k of failures.keys()) live(k);
      const entry = live(key) ?? { count: 0, until: Date.now() + windowMs };
      entry.count += 1;
      failures.set(key, entry);
    },
    clear: (key) => failures.delete(key),
  };
}

export function createApiRouter(store, sessions) {
  const router = Router();
  const attempts = createAttemptLimiter();

  /** Lets the request through only with a valid token for this role. */
  const only = (role) => (req, res, next) => {
    const session = sessions.read(/^Bearer (.+)$/.exec(req.get('authorization') ?? '')?.[1]);
    if (session?.role !== role) return res.status(401).json({ error: 'Your session has expired. Sign in again.' });
    req.session = session;
    next();
  };

  const signIn = async (role, identifier, check) => {
    const key = `${role}:${String(identifier ?? '').trim().toLowerCase()}`;
    attempts.check(key);
    const user = await check();
    if (user) attempts.clear(key);
    else attempts.fail(key);
    return user;
  };

  router.get('/health', (_req, res) => {
    res.json({ ok: true, storage: 'postgres', service: 'cini-smart-diaper' });
  });

  // ---- Auth -----------------------------------------------------------------
  router.post('/auth/staff/sign-in', wrap(async (req, res) => {
    const { identifier, email, password } = req.body ?? {};
    const user = await signIn('staff', identifier ?? email, () => store.signInStaff(identifier ?? email, password));
    if (!user) return res.status(401).json({ error: 'Invalid email/phone or password.' });
    res.json({ user, token: sessions.issue('staff', user.id, user.name) });
  }));

  router.post('/auth/admin/sign-in', wrap(async (req, res) => {
    const { email, password } = req.body ?? {};
    const admin = await signIn('admin', email, () => store.signInAdmin(email, password));
    if (!admin) return res.status(401).json({ error: 'Invalid email or password.' });
    res.json({ admin, token: sessions.issue('admin', admin.id, admin.name) });
  }));

  // ---- Who may call what ------------------------------------------------------
  router.use('/admin', only('admin'));
  router.use('/parent', only('parent'));
  router.use(['/staff', '/alerts', '/care-records', '/devices'], only('staff'));

  // ---- Admin ------------------------------------------------------------------
  router.get('/admin/overview', wrap(async (req, res) => {
    res.json(await store.adminOverview(req.session.id));
  }));
  router.post('/admin/staff', wrap(async (req, res) => {
    res.status(201).json(await store.adminCreateStaff(req.session.id, req.body ?? {}));
  }));
  router.put('/admin/staff/:id/babies', wrap(async (req, res) => {
    res.json(await store.adminSetStaffBabies(req.session.id, req.params.id, req.body?.babyIds));
  }));
  router.delete('/admin/staff/:id', wrap(async (req, res) => {
    res.json(await store.adminDeleteStaff(req.session.id, req.params.id));
  }));
  router.post('/admin/babies', wrap(async (req, res) => {
    res.status(201).json(await store.adminCreateBaby(req.session.id, req.body ?? {}));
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
    res.status(201).json({ account, token: sessions.issue('parent', account.id, account.name) });
  }));

  router.post('/auth/parent/sign-in', wrap(async (req, res) => {
    const { email, password } = req.body ?? {};
    const account = await signIn('parent', email, () => store.signInParent(email, password));
    if (!account) return res.status(401).json({ error: 'Invalid email or password.' });
    res.json({ account, token: sessions.issue('parent', account.id, account.name) });
  }));

  // ---- Scoped bootstraps -----------------------------------------------------
  router.get('/staff/bootstrap', wrap(async (req, res) => {
    const data = await store.staffBootstrap(req.session.id);
    if (!data.user) return res.status(401).json({ error: 'Staff account not found.' });
    res.json(data);
  }));

  router.get('/parent/bootstrap', wrap(async (req, res) => {
    const data = await store.parentBootstrap(req.session.id);
    if (!data.account) return res.status(401).json({ error: 'Account not found.' });
    res.json(data);
  }));

  // ---- Staff mutations --------------------------------------------------------
  router.post('/alerts/:id/acknowledge', wrap(async (req, res) => {
    const alert = await store.acknowledgeAlert(req.params.id, req.session.name, req.session.id);
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    res.json({ alert });
  }));

  router.post('/care-records', wrap(async (req, res) => {
    const b = req.body ?? {};
    const record = await store.saveCareRecord({
      staffId: req.session.id,
      babyId: b.babyId,
      diaperChanged: Boolean(b.diaperChanged),
      diaperChecked: Boolean(b.diaperChecked),
      skinInspected: Boolean(b.skinInspected),
      savedBy: req.session.name,
    });
    res.status(201).json({ record });
  }));

  router.post('/devices/pair', wrap(async (req, res) => {
    const b = req.body ?? {};
    await store.pairOrSwapSensor({
      staffId: req.session.id,
      babyId: b.babyId,
      deviceType: b.deviceType,
      newSensorId: b.newSensorId,
    });
    res.json({ ok: true });
  }));

  // ---- Parent mutations --------------------------------------------------------
  router.post('/parent/babies', wrap(async (req, res) => {
    const { name, birthDateLabel } = req.body ?? {};
    if (!String(name ?? '').trim()) {
      return res.status(400).json({ error: 'name is required.' });
    }
    const baby = await store.createParentBaby({ accountId: req.session.id, name, birthDateLabel });
    res.status(201).json({ baby });
  }));

  router.put('/parent/babies/:babyId/sensor', wrap(async (req, res) => {
    const { connected, sensorId } = req.body ?? {};
    const baby = await store.setParentSensor({ accountId: req.session.id, babyId: req.params.babyId, connected: !!connected, sensorId });
    res.json({ baby });
  }));

  router.post('/parent/diaper-logs', wrap(async (req, res) => {
    const b = req.body ?? {};
    const entry = await store.logDiaperChange({
      accountId: req.session.id,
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
      accountId: req.session.id,
      babyId: b.babyId,
      kind: b.kind,
      detail: b.detail,
      amountMl: Number(b.amountMl) || undefined,
      timeLabel: b.timeLabel,
    });
    res.status(201).json({ entry });
  }));

  router.post('/parent/notifications/read', wrap(async (req, res) => {
    await store.markNotificationRead(req.body?.id ?? null, req.session.id);
    res.json({ ok: true });
  }));

  router.put('/parent/account', wrap(async (req, res) => {
    const account = await store.updateParentAccount(req.session.id, req.body ?? {});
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
