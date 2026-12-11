// ---------------------------------------------------------------------------
// REST routes. All data is scoped to the authenticated staff/parent caller.
// ---------------------------------------------------------------------------
import { Router } from 'express';

export function createApiRouter(store) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true, storage: 'postgres', service: 'cini-smart-diaper' });
  });

  // ---- Auth -----------------------------------------------------------------
  router.post('/auth/staff/sign-in', async (req, res) => {
    const { identifier, email, password } = req.body ?? {};
    const user = await store.signInStaff(identifier ?? email, password);
    if (!user) return res.status(401).json({ error: 'Invalid email/phone or password.' });
    res.json({ user });
  });

  router.post('/auth/parent/sign-up', async (req, res) => {
    const { name, email, password } = req.body ?? {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
    try {
      const account = await store.signUpParent({ name, email, password });
      res.status(201).json({ account });
    } catch (e) {
      res.status(409).json({ error: e.message });
    }
  });

  router.post('/auth/parent/sign-in', async (req, res) => {
    const { email, password } = req.body ?? {};
    const account = await store.signInParent(email, password);
    if (!account) return res.status(401).json({ error: 'Invalid email or password.' });
    res.json({ account });
  });

  // ---- Scoped bootstraps -----------------------------------------------------
  router.get('/staff/bootstrap', async (req, res) => {
    const staffId = String(req.query.staffId ?? '');
    if (!staffId) return res.status(401).json({ error: 'staffId is required.' });
    res.json(await store.staffBootstrap(staffId));
  });

  router.get('/parent/bootstrap', async (req, res) => {
    const accountId = String(req.query.accountId ?? '');
    if (!accountId) return res.status(401).json({ error: 'accountId is required.' });
    res.json(await store.parentBootstrap(accountId));
  });

  // ---- Staff mutations --------------------------------------------------------
  router.post('/alerts/:id/acknowledge', async (req, res) => {
    const alert = await store.acknowledgeAlert(req.params.id, req.body?.by);
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    res.json({ alert });
  });

  router.post('/care-records', async (req, res) => {
    const b = req.body ?? {};
    const record = await store.saveCareRecord({
      babyId: b.babyId,
      diaperChanged: Boolean(b.diaperChanged),
      diaperChecked: Boolean(b.diaperChecked),
      skinInspected: Boolean(b.skinInspected),
      savedBy: b.savedBy,
    });
    res.status(201).json({ record });
  });

  router.post('/devices/pair', async (req, res) => {
    const b = req.body ?? {};
    await store.pairOrSwapSensor({ babyId: b.babyId, deviceType: b.deviceType, newSensorId: b.newSensorId });
    res.json({ ok: true });
  });

  // ---- Parent mutations --------------------------------------------------------
  router.post('/parent/babies', async (req, res) => {
    const { accountId, name, birthDateLabel } = req.body ?? {};
    if (!accountId || !name) return res.status(400).json({ error: 'accountId and name are required.' });
    const baby = await store.createParentBaby({ accountId, name, birthDateLabel });
    res.status(201).json({ baby });
  });

  router.post('/parent/diaper-logs', async (req, res) => {
    const b = req.body ?? {};
    const entry = await store.logDiaperChange({
      babyId: b.babyId,
      type: b.type,
      timeLabel: b.timeLabel,
      skinChecked: Boolean(b.skinChecked),
      notes: b.notes,
    });
    res.status(201).json({ entry });
  });

  router.post('/parent/feed-sleep', async (req, res) => {
    const b = req.body ?? {};
    const entry = await store.logFeedOrSleep({
      babyId: b.babyId,
      kind: b.kind,
      detail: b.detail,
      amountMl: Number(b.amountMl) || undefined,
    });
    res.status(201).json({ entry });
  });

  router.post('/parent/notifications/read', async (req, res) => {
    await store.markNotificationRead(req.body?.id ?? null, req.body?.accountId);
    res.json({ ok: true });
  });

  router.put('/parent/account', async (req, res) => {
    const { accountId, ...updates } = req.body ?? {};
    if (!accountId) return res.status(400).json({ error: 'accountId is required.' });
    const account = await store.updateParentAccount(accountId, updates);
    res.json({ account });
  });

  return router;
}
