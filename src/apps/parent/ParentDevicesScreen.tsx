import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, PillButton } from '../../components/primitives';
import { useAppState } from '../../state/AppStateContext';
import { ParentShell } from './ParentShell';
import { BLE_CONFIG, bleConfigured } from '../../ble/config';

const MODULE_ID = /^[A-Z0-9][A-Z0-9-]{3,39}$/;

/** Connected devices: add a diaper module (by its printed ID) to a baby, or remove it. */
export function ParentDevicesScreen() {
  const navigate = useNavigate();
  const { parentBabies, setParentSensor, liveSensors, connectLiveSensor, simulateLiveSensor, stopLiveSensor } = useAppState();
  const free = parentBabies.filter((b) => !b.diaperConnected);

  const [adding, setAdding] = useState(false);
  const [moduleId, setModuleId] = useState('');
  const [babyId, setBabyId] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const openAdd = () => {
    setAdding(true);
    setError(null);
    setMessage(null);
    setModuleId('');
    setBabyId(free[0]?.id ?? '');
  };

  const addDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = moduleId.trim().toUpperCase();
    if (!MODULE_ID.test(id)) {
      setError('Enter the module ID printed on the back of the module (letters, numbers and dashes, e.g. SD-4F21-A9).');
      return;
    }
    if (parentBabies.some((b) => b.sensorId === id)) {
      setError('That module is already paired with one of your babies.');
      return;
    }
    const baby = parentBabies.find((b) => b.id === babyId);
    if (!baby) {
      setError('Choose which baby this module is for.');
      return;
    }
    setError(null);
    setBusyId(baby.id);
    await new Promise((r) => setTimeout(r, 900)); // "searching for the module"
    const ok = await setParentSensor(baby.id, true, id);
    setBusyId(null);
    if (ok) {
      setAdding(false);
      setMessage(`Module ${id} is now paired with ${baby.name}.`);
    } else {
      setError('Could not pair the module. Please try again.');
    }
  };

  const scanAndPair = async () => {
    const baby = parentBabies.find((b) => b.id === babyId);
    if (!baby) { setError('Choose which baby this module is for.'); return; }
    setError(null);
    setBusyId(baby.id);
    const res = await connectLiveSensor(baby.id);
    setBusyId(null);
    if (res.ok) { setAdding(false); setMessage(`Module paired with ${baby.name} over Bluetooth. Live alerts are on.`); }
    else setError(res.error ?? 'Could not connect to the module.');
  };

  const goLive = async (id: string, name: string) => {
    setMessage(null);
    setBusyId(id);
    const res = await connectLiveSensor(id);
    setBusyId(null);
    setMessage(res.ok ? `Connected to ${name}’s module. You’ll get an alert as soon as the diaper is wet.` : res.error ?? 'Could not connect.');
  };

  const remove = async (id: string, name: string) => {
    await stopLiveSensor(id);
    try { localStorage.removeItem(`cini:ble:device:${id}`); } catch { /* storage unavailable */ }
    setBusyId(id);
    setMessage(null);
    const ok = await setParentSensor(id, false);
    setBusyId(null);
    setMessage(ok ? `${name}’s module was removed.` : 'Something went wrong. Please try again.');
  };

  return (
    <ParentShell activeTab="profile">
      <div className="parent-back-row">
        <button type="button" className="parent-icon-circle" aria-label="Back to profile" onClick={() => navigate('/parent/profile')}>
          <img src="/assets/parent/back.svg" alt="" width={20} height={20} />
        </button>
        <h1 className="parent-back-row__title">Connected devices</h1>
        <span style={{ width: 48 }} aria-hidden="true" />
      </div>

      <p style={{ margin: 0, fontSize: 15, color: '#70727a' }}>
        Each baby has one smart diaper module. Keep Bluetooth on and the module close to your phone while adding it.
      </p>

      {parentBabies.length === 0 ? (
        <Card variant="parent">
          <div style={{ padding: 20, display: 'grid', gap: 12 }}>
            <strong style={{ fontSize: 17 }}>No baby profile yet</strong>
            <span style={{ fontSize: 14, color: '#70727a' }}>Add your baby first, then add their diaper module here.</span>
            <PillButton variant="parent-lime" onClick={() => navigate('/parent/home')}>Add a baby</PillButton>
          </div>
        </Card>
      ) : (
        <>
          {parentBabies.map((baby) => (
            <Card variant="parent" key={baby.id}>
              <div style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
                <span className="parent-chip-44" style={{ background: baby.diaperConnected ? '#cdee3d' : '#f0f1f4' }}>
                  <img src="/assets/parent/device.svg" alt="" width={22} height={22} />
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="parent-list-row__title" style={{ display: 'block', fontSize: 16 }}>{baby.name}</span>
                  <span className="parent-list-row__sub" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', flex: 'none', background: baby.diaperConnected ? '#2fbf71' : '#b6bac1' }} />
                    {busyId === baby.id
                      ? 'Searching for the module…'
                      : baby.diaperConnected
                        ? `${baby.sensorId ? `Module ${baby.sensorId} · ` : ''}Connected · Battery ${baby.diaperBatteryPct}%`
                        : 'No module added'}
                  </span>
                </span>
                {baby.diaperConnected && !liveSensors[baby.id] && (
                  <button
                    type="button"
                    className="parent-section-link"
                    style={{ fontSize: 14, color: '#b4441c' }}
                    disabled={busyId === baby.id}
                    onClick={() => remove(baby.id, baby.name)}
                  >
                    Remove
                  </button>
                )}
              </div>
              {baby.diaperConnected && (() => {
                const live = liveSensors[baby.id];
                const wet = !!live && live.moisturePct >= BLE_CONFIG.threshold;
                return (
                  <div style={{ padding: '0 18px 18px', display: 'grid', gap: 12 }}>
                    {live ? (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: live.mode === 'connecting' ? '#e0a400' : '#2fbf71' }} />
                            {live.mode === 'connecting' ? 'Connecting…' : live.mode === 'simulated' ? 'Live · simulation' : 'Live · Bluetooth'}
                          </span>
                          <span style={{ color: wet ? '#b4441c' : '#101117' }}>{wet ? 'Wet' : 'Dry'} · {live.moisturePct}%</span>
                        </div>
                        <div role="meter" aria-label="Moisture" aria-valuemin={0} aria-valuemax={100} aria-valuenow={live.moisturePct}
                          style={{ height: 10, borderRadius: 999, background: '#f0f1f4', overflow: 'hidden', position: 'relative' }}>
                          <div style={{ width: `${live.moisturePct}%`, height: '100%', borderRadius: 999, background: wet ? '#f08a5d' : '#cdee3d', transition: 'width .6s ease' }} />
                          <span aria-hidden="true" style={{ position: 'absolute', top: 0, bottom: 0, left: `${BLE_CONFIG.threshold}%`, width: 2, background: '#101117', opacity: 0.35 }} />
                        </div>
                        <PillButton variant="parent-outline" onClick={() => stopLiveSensor(baby.id)}>Stop live alerts</PillButton>
                      </>
                    ) : (
                      <>
                        <PillButton variant="parent-lime" disabled={busyId === baby.id} onClick={() => goLive(baby.id, baby.name)}>
                          {busyId === baby.id ? 'Connecting…' : 'Connect via Bluetooth'}
                        </PillButton>
                        <PillButton variant="parent-outline" onClick={() => simulateLiveSensor(baby.id)}>Simulate a wet diaper</PillButton>
                      </>
                    )}
                  </div>
                );
              })()}
            </Card>
          ))}

          {!adding ? (
            free.length > 0 ? (
              <PillButton variant="parent-lime" size="lg" onClick={openAdd}>+ Add a device</PillButton>
            ) : (
              <p style={{ margin: 0, fontSize: 14, color: '#70727a' }}>Every baby already has a module. Remove one to add a different module.</p>
            )
          ) : (
            <Card variant="parent">
              <form onSubmit={addDevice} style={{ padding: 20, display: 'grid', gap: 16 }}>
                <strong style={{ fontSize: 18 }}>Add a diaper module</strong>
                <div>
                  <label className="parent-field-label" htmlFor="module-id">Module ID</label>
                  <div className="parent-input-wrap">
                    <img src="/assets/parent/device.svg" alt="" width={20} height={20} />
                    <input
                      id="module-id"
                      className="parent-input"
                      placeholder="e.g. SD-4F21-A9"
                      value={moduleId}
                      onChange={(e) => setModuleId(e.target.value.toUpperCase())}
                      autoComplete="off"
                      autoFocus
                    />
                  </div>
                  <span style={{ display: 'block', marginTop: 6, fontSize: 12.5, color: '#70727a' }}>
                    Printed on the back of the module and on its box.
                  </span>
                </div>
                <div>
                  <label className="parent-field-label" htmlFor="module-baby">For which baby?</label>
                  <div className="parent-input-wrap">
                    <select
                      id="module-baby"
                      className="parent-input"
                      value={babyId}
                      onChange={(e) => setBabyId(e.target.value)}
                      style={{ background: 'transparent', border: 0 }}
                    >
                      {free.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                </div>
                {error && <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#c2410c' }}>{error}</p>}
                <PillButton type="button" variant="parent-lime" disabled={busyId !== null} onClick={scanAndPair}>
                  {busyId ? 'Searching…' : 'Scan with Bluetooth'}
                </PillButton>
                {!bleConfigured() && (
                  <span style={{ fontSize: 12.5, color: '#70727a' }}>
                    Bluetooth scanning needs the module’s IDs in the app settings. Until then, pair by module ID below.
                  </span>
                )}
                <PillButton type="submit" variant="parent-outline" disabled={busyId !== null}>
                  {busyId ? 'Pairing…' : 'Pair by module ID'}
                </PillButton>
                <PillButton type="button" variant="parent-outline" onClick={() => setAdding(false)}>Cancel</PillButton>
              </form>
            </Card>
          )}
        </>
      )}

      {message && <p role="status" style={{ margin: 0, fontSize: 14, color: '#101117', fontWeight: 600 }}>{message}</p>}
    </ParentShell>
  );
}
