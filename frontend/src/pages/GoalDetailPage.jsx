import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  getGoal,
  getGoalProgress,
  getGoalStreak,
  getGoalSummary,
  getGoalEntries,
  createGoalEntry,
  updateGoal,
  updateGoalEntry,
  deleteGoalEntry,
} from '../api/goals';
import { getTemplates } from '../api/templates';
import { LoadingSpinner, EmptyState, ErrorAlert } from '../components/StateFeedback';
import { RemindersCard } from '../components/RemindersCard';
import { friendlyFields } from '../lib/messages';

const EDIT_WINDOW_DAYS = 7;

// F-13 S-12: "1 day" / "N days"
const formatDays = (n) => (n === 1 ? '1 day' : `${n} days`);

function todayBangkok() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());
}

function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function GoalDetailPage() {
  const { id } = useParams();
  const [goal, setGoal] = useState(null);
  const [progress, setProgress] = useState(null);
  const [streak, setStreak] = useState(null); // F-13: null = ยังไม่โหลด/โหลดไม่สำเร็จ → แสดง "–"

  // Summary State (F-14)
  const [summary, setSummary] = useState(null);
  const [summaryFailed, setSummaryFailed] = useState(false);
  const [summaryFrom, setSummaryFrom] = useState('');
  const [summaryTo, setSummaryTo] = useState('');
  const [summaryErrors, setSummaryErrors] = useState({});
  // ช่วงที่กรองอยู่ (null = ช่วงเริ่มต้นของ backend) ใช้ตอนโหลดซ้ำหลังบันทึก/แก้/ลบ entry
  const summaryRange = useRef(null);
  const [entries, setEntries] = useState([]);
  const [template, setTemplate] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Entry Form State
  const [entryDate, setEntryDate] = useState('');
  const [minutes, setMinutes] = useState(30);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Edit/Delete Entry State (F-11)
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState('');
  const [entryNotice, setEntryNotice] = useState('');
  const [rowBusy, setRowBusy] = useState(false);

  // Edit Goal State (F-10)
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalTarget, setGoalTarget] = useState('');
  const [goalEnd, setGoalEnd] = useState('');
  const [goalFieldErrors, setGoalFieldErrors] = useState({});
  const [goalFormError, setGoalFormError] = useState('');
  const [goalNotice, setGoalNotice] = useState('');
  const [goalSaving, setGoalSaving] = useState(false);

  // Default entry date to today
  useEffect(() => {
    setEntryDate(todayBangkok());
  }, []);

  // F-13 (S-12): streak เป็นข้อมูลเสริม โหลดไม่สำเร็จก็ไม่ให้หน้าล้ม แสดง "–" แทน
  const loadStreak = useCallback(async () => {
    try {
      const res = await getGoalStreak(id);
      setStreak(res.streak);
    } catch {
      setStreak(null);
    }
  }, [id]);

  // F-14 (S-15, S-16): โหลดสรุป; 400 แสดงข้อความใต้ช่องและคงค่าเดิม, error อื่นแสดง "Summary is unavailable."
  // คืน true เมื่อสำเร็จ
  const loadSummary = useCallback(
    async (range) => {
      try {
        const res = range ? await getGoalSummary(id, range) : await getGoalSummary(id);
        setSummary(res.summary);
        setSummaryFrom(res.summary.from);
        setSummaryTo(res.summary.to);
        setSummaryErrors({});
        setSummaryFailed(false);
        return true;
      } catch (err) {
        if (err && err.status === 400 && err.data?.fields) {
          setSummaryErrors(friendlyFields(err.data.fields));
        } else {
          setSummaryFailed(true);
        }
        return false;
      }
    },
    [id]
  );

  const reloadSummary = useCallback(() => loadSummary(summaryRange.current), [loadSummary]);

  const loadGoalData = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      const [goalRes, progRes, entriesRes, tplRes] = await Promise.all([
        getGoal(id),
        getGoalProgress(id),
        getGoalEntries(id),
        // ชื่อและช่วงของแม่แบบใช้แสดงผลเท่านั้น ถ้าโหลดไม่ได้ก็ไม่ให้หน้าล้ม
        Promise.resolve(getTemplates()).catch(() => null),
      ]);
      setGoal(goalRes.goal);
      setTemplate(
        ((tplRes && tplRes.templates) || []).find((t) => t.id === goalRes.goal.template_id) || null
      );
      setProgress(progRes.progress);
      setEntries(entriesRes.entries || []);
      loadStreak();
      reloadSummary();
    } catch (err) {
      if (err.status === 404) setNotFound(true);
      setError(err.status === 404 ? 'Goal not found' : 'Failed to load goal details');
    } finally {
      setLoading(false);
    }
  }, [id, loadStreak, reloadSummary]);

  useEffect(() => {
    loadGoalData();
  }, [loadGoalData]);

  const refreshEntriesAndProgress = async () => {
    const [progRes, entriesRes] = await Promise.all([
      getGoalProgress(id),
      getGoalEntries(id),
    ]);
    setProgress(progRes.progress);
    setEntries(entriesRes.entries || []);
    loadStreak();
    reloadSummary();
  };

  // F-10: โหลด goal และ progress ใหม่ (ไม่ใช้ loadGoalData เพราะจะกระพริบเป็นหน้า loading)
  const refreshGoalAndProgress = async () => {
    const [goalRes, progRes] = await Promise.all([getGoal(id), getGoalProgress(id)]);
    setGoal(goalRes.goal);
    setProgress(progRes.progress);
    loadStreak();
    reloadSummary();
  };

  // F-14: กรองช่วงวันที่ / กลับช่วงเริ่มต้น
  const handleSummaryApply = async (e) => {
    e.preventDefault();
    const range = { from: summaryFrom, to: summaryTo };
    if (await loadSummary(range)) summaryRange.current = range;
  };

  const handleSummaryReset = async () => {
    summaryRange.current = null;
    await loadSummary(null);
  };

  const startGoalEdit = () => {
    setGoalNotice('');
    setGoalFormError('');
    setGoalFieldErrors({});
    setGoalTarget(String(goal.target_minutes));
    setGoalEnd(goal.end_date);
    setEditingGoal(true);
  };

  const cancelGoalEdit = () => {
    setEditingGoal(false);
    setGoalFormError('');
    setGoalFieldErrors({});
  };

  const handleGoalSave = async (e) => {
    e.preventDefault();
    setGoalFormError('');
    setGoalFieldErrors({});
    setGoalNotice('');
    setGoalSaving(true);
    try {
      await updateGoal(id, { target_minutes: Number(goalTarget), end_date: goalEnd });
      setEditingGoal(false);
      await refreshGoalAndProgress();
    } catch (err) {
      if (err.status === 409) {
        // goal จบไปแล้ว: ปิดฟอร์ม แจ้งผู้ใช้ และโหลดสถานะล่าสุด (ปุ่มแก้จะหายไป)
        setEditingGoal(false);
        setGoalNotice('This goal has ended and can no longer be edited.');
        try {
          await refreshGoalAndProgress();
        } catch {
          /* ถ้ารีเฟรชไม่ได้ ผู้ใช้ยังเห็นข้อความแจ้งอยู่ */
        }
      } else if (err.data?.fields) {
        setGoalFieldErrors(friendlyFields(err.data.fields, template));
      } else {
        setGoalFormError(err.message || 'Failed to update goal');
      }
    } finally {
      setGoalSaving(false);
    }
  };

  // S-14: ปุ่มแก้/ลบแสดงเฉพาะ entry_date >= วันนี้ − 7 และ goal active
  // (UI ไม่ใช่การป้องกัน — backend ตรวจ S-1 เองเสมอ)
  const canModify = (entry) =>
    goal?.status === 'active' && entry.entry_date >= addDays(todayBangkok(), -EDIT_WINDOW_DAYS);

  const startEdit = (entry) => {
    setEntryNotice('');
    setEditError('');
    setEditingId(entry.id);
    setEditValue(String(entry.minutes));
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError('');
  };

  // 409/404: entry เปลี่ยนสถานะไปแล้ว → แจ้งผู้ใช้และโหลดรายการใหม่
  const handleStaleEntry = async (err) => {
    setEditingId(null);
    setEditError('');
    setEntryNotice(
      err.status === 409
        ? 'This entry can no longer be edited.'
        : 'This entry no longer exists.'
    );
    try {
      await refreshEntriesAndProgress();
    } catch {
      /* ถ้ารีเฟรชไม่ได้ ผู้ใช้ยังเห็นข้อความแจ้งอยู่ */
    }
  };

  const handleEditSave = async (entry) => {
    setEditError('');
    setEntryNotice('');
    setRowBusy(true);
    try {
      await updateGoalEntry(id, entry.id, { minutes: Number(editValue) });
      setEditingId(null);
      await refreshEntriesAndProgress();
    } catch (err) {
      if (err.status === 409 || err.status === 404) {
        await handleStaleEntry(err);
      } else if (err.data?.fields?.minutes) {
        setEditError(friendlyFields(err.data.fields, template).minutes);
      } else {
        setEditError(err.message || 'Failed to update entry');
      }
    } finally {
      setRowBusy(false);
    }
  };

  const handleDelete = async (entry) => {
    setEntryNotice('');
    if (!window.confirm(`Delete the entry for ${entry.entry_date} (${entry.minutes} mins)?`)) return;
    setRowBusy(true);
    try {
      await deleteGoalEntry(id, entry.id);
      if (editingId === entry.id) setEditingId(null);
      await refreshEntriesAndProgress();
    } catch (err) {
      if (err.status === 409 || err.status === 404) {
        await handleStaleEntry(err);
      } else {
        setEntryNotice(err.message || 'Failed to delete entry');
      }
    } finally {
      setRowBusy(false);
    }
  };

  const handleEntrySubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const sent = Number(minutes);
      const res = await createGoalEntry(id, {
        entry_date: entryDate,
        minutes: sent,
      });
      // Lab 7 #60 (AC-F05-10): ยอดที่ได้กลับมากกว่าค่าที่ส่ง = บวกเข้า entry เดิมของวันนั้น
      const saved = res?.entry;
      if (saved && saved.minutes > sent) {
        setSuccessMsg(`Added ${sent} min. Total for ${saved.entry_date} is now ${saved.minutes} min.`);
      } else {
        setSuccessMsg('Habit entry recorded successfully!');
      }
      // Reload progress and entries
      const [progRes, entriesRes] = await Promise.all([
        getGoalProgress(id),
        getGoalEntries(id),
      ]);
      setProgress(progRes.progress);
      setEntries(entriesRes.entries || []);
      loadStreak();
      reloadSummary();
    } catch (err) {
      if (err.status === 409) {
        setFormError('This goal has ended.');
      } else if (err.data?.fields) {
        setFieldErrors(friendlyFields(err.data.fields, template));
        setFormError('Please check entry input values');
      } else {
        setFormError(err.message || 'Failed to record entry');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading goal details..." />;
  if (error) {
    return (
      <div className="page-container">
        <ErrorAlert message={error} onRetry={notFound ? null : loadGoalData} />
        <Link to="/goals">← Back to Goals</Link>
      </div>
    );
  }
  if (!goal) return <EmptyState message="Goal not found" />;

  const isEnded = goal.status === 'ended';

  return (
    <div className="page-container goal-detail-page">
      <div className="detail-breadcrumb">
        <Link to="/goals">← Back to Goals</Link>
      </div>

      <header className="page-header">
        <div className="header-with-status">
          <h1>{template ? template.name : `Goal #${goal.id}`}</h1>
          <span className={`status-tag tag-${goal.status}`}>{goal.status}</span>
        </div>
        <p className="page-subtitle">
          {template && <>Allowed per day: {template.min_value}–{template.max_value} mins | </>}
          Period: {goal.start_date} to {goal.end_date} | Target: {goal.target_minutes} mins
        </p>
      </header>

      {/* Edit Goal (F-10, S-15: ปุ่มเฉพาะ goal ที่ active — backend ตรวจ S-1 เองเสมอ) */}
      {goalNotice && (
        <p className="field-error" role="alert">
          {goalNotice}
        </p>
      )}
      {!isEnded && !editingGoal && (
        <button type="button" className="btn-secondary goal-edit-btn" onClick={startGoalEdit}>
          Edit goal
        </button>
      )}
      {editingGoal && (
        <form onSubmit={handleGoalSave} className="dashboard-card form-card goal-edit-form" data-testid="goal-edit-form">
          <h3>Edit Goal</h3>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="goal-target">Target minutes</label>
              <input
                id="goal-target"
                type="number"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
              />
              {goalFieldErrors.target_minutes && (
                <span className="field-error">{goalFieldErrors.target_minutes}</span>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="goal-end">End date</label>
              <input
                id="goal-end"
                type="date"
                value={goalEnd}
                onChange={(e) => setGoalEnd(e.target.value)}
              />
              {goalFieldErrors.end_date && <span className="field-error">{goalFieldErrors.end_date}</span>}
            </div>
          </div>
          {(goalFieldErrors.body || goalFormError) && (
            <p className="field-error">{goalFieldErrors.body || goalFormError}</p>
          )}
          <div className="entry-actions">
            <button type="submit" className="btn-primary" disabled={goalSaving}>
              Save
            </button>
            <button type="button" className="btn-secondary" onClick={cancelGoalEdit} disabled={goalSaving}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Progress Summary Card (F-06, BR-06) */}
      <div className="dashboard-card progress-card" data-testid="progress-summary">
        <h3>Overall Progress</h3>
        <div className="progress-metrics">
          <div className="metric-box">
            <span className="metric-label">Completed</span>
            <span className="metric-value" data-testid="total-minutes">
              {progress?.total_minutes || 0} mins
            </span>
          </div>
          <div className="metric-box">
            <span className="metric-label">Target</span>
            <span className="metric-value">{progress?.target_minutes || goal.target_minutes} mins</span>
          </div>
          <div className="metric-box">
            <span className="metric-label">Progress</span>
            <span className="metric-value metric-percent" data-testid="progress-percent">
              {progress?.percent !== undefined ? `${progress.percent}%` : '0%'}
            </span>
          </div>
          {/* F-13 (FR-14): streak ของ goal นี้ */}
          <div className="metric-box metric-box-streak">
            <span className="metric-label">Current streak</span>
            <span className="metric-value" data-testid="current-streak">
              {streak ? formatDays(streak.current_days) : '–'}
            </span>
          </div>
          <div className="metric-box metric-box-streak">
            <span className="metric-label">Longest streak</span>
            <span className="metric-value" data-testid="longest-streak">
              {streak ? formatDays(streak.longest_days) : '–'}
            </span>
          </div>
        </div>

        <div className="progress-bar-container">
          <div
            className="progress-bar-fill"
            style={{ width: `${Math.min(progress?.percent || 0, 100)}%` }}
          ></div>
        </div>
      </div>

      {/* Reminders Card (F-15, FR-16): ถัดจาก Overall Progress; goal ที่จบแล้วดูได้อย่างเดียว */}
      <RemindersCard goalId={id} readOnly={isEnded} />

      {/* Summary Card (F-14, FR-15) */}
      <div className="dashboard-card summary-card" data-testid="summary-card">
        <h3>Summary</h3>
        <form className="summary-filter" onSubmit={handleSummaryApply} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="summaryFrom">From</label>
              <input
                id="summaryFrom"
                type="date"
                value={summaryFrom}
                onChange={(e) => setSummaryFrom(e.target.value)}
              />
              {summaryErrors.from && <div className="field-error">{summaryErrors.from}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="summaryTo">To</label>
              <input
                id="summaryTo"
                type="date"
                value={summaryTo}
                onChange={(e) => setSummaryTo(e.target.value)}
              />
              {summaryErrors.to && <div className="field-error">{summaryErrors.to}</div>}
            </div>
          </div>
          <div className="summary-actions">
            <button type="submit" className="btn-primary">Apply</button>
            <button type="button" className="btn-secondary" onClick={handleSummaryReset}>Reset</button>
          </div>
        </form>

        {summaryFailed ? (
          <p className="text-muted">Summary is unavailable.</p>
        ) : summary ? (
          <>
            <div className="progress-metrics">
              <div className="metric-box">
                <span className="metric-label">Status</span>
                <span className="metric-value" data-testid="summary-status">
                  {summary.status === 'ended' ? 'Ended' : 'Active'}
                </span>
              </div>
              <div className="metric-box">
                <span className="metric-label">Days recorded</span>
                <span className="metric-value" data-testid="summary-days">{summary.days_recorded}</span>
              </div>
              <div className="metric-box">
                <span className="metric-label">Total minutes</span>
                <span className="metric-value" data-testid="summary-minutes">{summary.total_minutes}</span>
              </div>
            </div>
            {summary.weeks.length === 0 ? (
              <p className="text-muted">No data in this range.</p>
            ) : (
              <table className="entries-table summary-weeks">
                <thead>
                  <tr>
                    <th>Week of</th>
                    <th>Days</th>
                    <th>Minutes</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.weeks.map((w) => (
                    <tr key={w.week_start}>
                      <td>{w.week_start}</td>
                      <td>{w.days_recorded}</td>
                      <td>{w.total_minutes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        ) : null}
      </div>

      {/* Daily Entry Form (F-05) */}
      <div className="dashboard-card form-card">
        <h3>Record Daily Study Minutes</h3>
        {isEnded ? (
          <p className="text-muted">
            This goal has ended ({goal.end_date}). New entries cannot be added 
          </p>
        ) : (
          <>
            <form onSubmit={handleEntrySubmit} className="form-grid">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="entry-date">Date</label>
                  <input
                    id="entry-date"
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    required
                  />
                  {fieldErrors.entry_date && (
                    <span className="field-error">{fieldErrors.entry_date}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="minutes">Minutes Studied</label>
                  <input
                    id="minutes"
                    type="number"
                    min="1"
                    max="960"
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    required
                  />
                  {fieldErrors.minutes && (
                    <span className="field-error">{fieldErrors.minutes}</span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                disabled={submitting}
                data-testid="record-entry-btn"
              >
                {submitting ? 'Recording...' : 'Record Minutes'}
              </button>
            </form>
            {successMsg && <div className="alert alert-success" role="status">{successMsg}</div>}
            {formError && <ErrorAlert message={formError} />}
          </>
        )}
      </div>

      {/* History Entries List (F-06, FR-10) */}
      <div className="list-section">
        <h3>Recorded Daily Habits</h3>
        {entries.length === 0 ? (
          <EmptyState message="No habit entries recorded for this goal yet." />
        ) : (
          <div className="entries-table-container">
            {entryNotice && <ErrorAlert message={entryNotice} />}
            <table className="entries-table" data-testid="entries-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Minutes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((item) => {
                  const editable = canModify(item);
                  const isEditing = editingId === item.id;
                  return (
                    <tr key={item.id} data-testid={`entry-row-${item.id}`}>
                      <td>{item.entry_date}</td>
                      <td>
                        {isEditing ? (
                          <div className="entry-edit-field">
                            <input
                              type="number"
                              aria-label={`Minutes for ${item.entry_date}`}
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleEditSave(item);
                                if (e.key === 'Escape') cancelEdit();
                              }}
                              autoFocus
                            />
                            {editError && <span className="field-error">{editError}</span>}
                          </div>
                        ) : (
                          <>{item.minutes} mins</>
                        )}
                      </td>
                      <td className="entry-actions">
                        {editable && isEditing && (
                          <>
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={() => handleEditSave(item)}
                              disabled={rowBusy}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={cancelEdit}
                              disabled={rowBusy}
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        {editable && !isEditing && (
                          <>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              aria-label={`Edit entry ${item.entry_date}`}
                              onClick={() => startEdit(item)}
                              disabled={rowBusy}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              aria-label={`Delete entry ${item.entry_date}`}
                              onClick={() => handleDelete(item)}
                              disabled={rowBusy}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

