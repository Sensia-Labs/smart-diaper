// ---------------------------------------------------------------------------
// REST routes. All routes receive the store instance via closure.
// ---------------------------------------------------------------------------
import { Router } from 'express';

export function createApiRouter(store) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true, storage: store.mode, service: 'cini-smart-diaper' });
  });

  // ---- Bootstrap: everything the frontend needs in one call ------------------
  router.get('/bootstrap', (_req, res) => {
    res.json(store.bootstrap());
  });

  // ---- Staff auth ------------------------------------------------------------
  router.post('/staff/sign-in', async (req, res) => {
    const user = await store.signInStaff(req.body?.email);
    res.json({ user });
  });

  // ---- Staff mutations ---------------------------------------------------------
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
    res.status(201).json({ record, state: store.bootstrap() });
  });

  router.post('/devices/pair', async (req, res) => {
    const b = req.body ?? {};
    await store.pairOrSwapSensor({
      babyId: b.babyId,
      deviceType: b.deviceType,
      newSensorId: b.newSensorId,
    });
    res.json({ state: store.bootstrap() });
  });

  // ---- Parent mutations --------------------------------------------------------
  router.post('/parent/diaper-logs', async (req, res) => {
    const b = req.body ?? {};
    const entry = await store.logDiaperChange({
      babyId: b.babyId,
      type: b.type,
      timeLabel: b.timeLabel,
      skinChecked: Boolean(b.skinChecked),
      notes: b.notes,
    });
    res.status(201).json({ entry, state: store.bootstrap() });
  });

  router.post('/parent/feed-sleep', async (req, res) => {
    const b = req.body ?? {};
    const entry = await store.logFeedOrSleep({
      babyId: b.babyId,
      kind: b.kind,
      detail: b.detail,
      amountMl: Number(b.amountMl) || undefined,
    });
    res.status(201).json({ entry, state: store.bootstrap() });
  });

  router.post('/parent/notifications/read', async (req, res) => {
    const notifications = await store.markNotificationRead(req.body?.id ?? null);
    res.json({ notifications });
  });

  router.put('/parent/account', async (req, res) => {
    const account = await store.updateParentAccount(req.body ?? {});
    res.json({ account });
  });

  return router;
}
