import React, { useState, useEffect, useCallback } from 'react';
import { getGoalReminders, createGoalReminder, deleteGoalReminder } from '../api/goals';
import { friendlyFields } from '../lib/messages';

// F-15 (FR-16): การ์ด "Reminders" ในหน้ารายละเอียด goal
// Contract: docs/sprints/sprint-3/F-15-reminders.md §2 UI
// ตารางเตือนเก็บและแสดงเท่านั้น ระบบไม่ส่งข้อความจริง (S-8)

// day_of_week ตาม ISO: 1 = Monday ถึง 7 = Sunday (S-2)
const DAYS = [
  { value: 1, short: 'Mon', long: 'Monday' },
  { value: 2, short: 'Tue', long: 'Tuesday' },
  { value: 3, short: 'Wed', long: 'Wednesday' },
  { value: 4, short: 'Thu', long: 'Thursday' },
  { value: 5, short: 'Fri', long: 'Friday' },
  { value: 6, short: 'Sat', long: 'Saturday' },
  { value: 7, short: 'Sun', long: 'Sunday' },
];

const slotLabel = (r) => `${DAYS[r.day_of_week - 1]?.short ?? r.day_of_week} ${r.time}`;

const MSG_CONFLICT = 'This reminder already exists, or the goal has ended.';

/**
 * @param {{ goalId: string, readOnly: boolean }} props
 *        readOnly = goal จบแล้ว: แสดงรายการอย่างเดียว ไม่มีฟอร์มและปุ่มลบ (backend ตรวจ 409 เองเสมอ)
 */
export function RemindersCard({ goalId, readOnly }) {
  const [reminders, setReminders] = useState(null); // null = ยังโหลดไม่เสร็จ
  const [loadFailed, setLoadFailed] = useState(false);
  const [day, setDay] = useState('1');
  const [time, setTime] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  // S-15: ตารางเป็นข้อมูลเสริม โหลดไม่สำเร็จก็ไม่ให้หน้าหลักล้ม
  const load = useCallback(async () => {
    try {
      const res = await getGoalReminders(goalId);
      setReminders(res.reminders || []);
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, [goalId]);

  useEffect(() => {
    load();
  }, [load]);

  const clearMessages = () => {
    setFieldErrors({});
    setNotice('');
  };

  // 409 (ซ้ำหรือ goal จบแล้ว): แจ้งผู้ใช้แล้วโหลดรายการใหม่
  const handleError = async (err, fallback) => {
    if (err?.status === 409) {
      setNotice(MSG_CONFLICT);
      await load();
    } else if (err?.status === 404) {
      await load(); // ช่องถูกลบไปแล้ว
    } else if (err?.status === 400 && err.data?.fields) {
      setFieldErrors(friendlyFields(err.data.fields));
    } else {
      setNotice(err?.message || fallback);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    clearMessages();
    setBusy(true);
    try {
      await createGoalReminder(goalId, { day_of_week: Number(day), time });
      setTime('');
      await load();
    } catch (err) {
      await handleError(err, 'Failed to add reminder');
    } finally {
      setBusy(false);
    }
  };

  // S-5: ลบทันทีไม่ถามยืนยัน
  const handleRemove = async (reminder) => {
    clearMessages();
    setBusy(true);
    try {
      await deleteGoalReminder(goalId, reminder.id);
      await load();
    } catch (err) {
      await handleError(err, 'Failed to remove reminder');
    } finally {
      setBusy(false);
    }
  };

  let list = null;
  if (loadFailed) {
    list = <p className="text-muted">Reminders could not be loaded.</p>;
  } else if (reminders && reminders.length === 0) {
    list = <p className="text-muted">No reminders yet.</p>;
  } else if (reminders) {
    list = (
      <ul className="reminder-list" data-testid="reminder-list">
        {reminders.map((r) => {
          const label = slotLabel(r);
          return (
            <li key={r.id} className="reminder-item">
              <span className="reminder-slot">{label}</span>
              {!readOnly && (
                <button
                  type="button"
                  className="btn-danger btn-sm"
                  aria-label={`Remove reminder ${label}`}
                  onClick={() => handleRemove(r)}
                  disabled={busy}
                >
                  Remove
                </button>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="dashboard-card reminders-card" data-testid="reminders-card">
      <h3>Reminders</h3>
      <p className="text-muted reminders-note">Reminders are shown here only. No messages are sent.</p>
      {list}
      {notice && (
        <p className="field-error" role="alert">
          {notice}
        </p>
      )}
      {!readOnly && (
        <form className="reminder-form" onSubmit={handleAdd} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reminder-day">Day</label>
              <select
                id="reminder-day"
                aria-label="Reminder day"
                value={day}
                onChange={(e) => setDay(e.target.value)}
              >
                {DAYS.map((d) => (
                  <option key={d.value} value={String(d.value)}>
                    {d.long}
                  </option>
                ))}
              </select>
              {fieldErrors.day_of_week && <span className="field-error">{fieldErrors.day_of_week}</span>}
            </div>
            <div className="form-group">
              <label htmlFor="reminder-time">Time</label>
              <input
                id="reminder-time"
                type="time"
                aria-label="Reminder time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
              {fieldErrors.time && <span className="field-error">{fieldErrors.time}</span>}
            </div>
          </div>
          <div className="reminder-actions">
            <button type="submit" className="btn-primary" disabled={busy}>
              Add reminder
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
