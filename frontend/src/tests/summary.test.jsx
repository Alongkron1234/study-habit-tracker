import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { GoalDetailPage } from '../pages/GoalDetailPage';
import * as tplApi from '../api/templates';
import * as goalApi from '../api/goals';

// F-14 UI (AC-F14-09, S-15, S-16): การ์ด "Summary" ในหน้ารายละเอียด goal
// Contract: docs/sprints/sprint-3/F-14-summary-filter.md (v1.1) TEST-F14-10a ถึง 10e
// (TEST-F14-10f อยู่ใน messages.test.js, TEST-F14-11 เป็น manual demo)

vi.mock('../api/templates', () => ({
  getTemplates: vi.fn(),
  createTemplate: vi.fn(),
}));

vi.mock('../api/goals', () => ({
  getGoals: vi.fn(),
  getGoal: vi.fn(),
  createGoal: vi.fn(),
  updateGoal: vi.fn(),
  getGoalProgress: vi.fn(),
  getGoalEntries: vi.fn(),
  createGoalEntry: vi.fn(),
  updateGoalEntry: vi.fn(),
  deleteGoalEntry: vi.fn(),
  getGoalStreak: vi.fn(),
  getGoalSummary: vi.fn(),
}));

const todayBkk = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());

function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

const TODAY = todayBkk();
const template = { id: 10, name: 'Reading', unit: 'minutes', min_value: 10, max_value: 120, is_archived: false };
// goal active เพื่อให้ฟอร์มบันทึก entry ใช้ได้ (TEST-F14-10e); ค่าสรุปมาจาก mock ของ API
const goal = {
  id: 5,
  template_id: 10,
  status: 'active',
  start_date: addDays(TODAY, -10),
  end_date: addDays(TODAY, 29),
  target_minutes: 600,
};
const entries = [{ id: 1, entry_date: addDays(TODAY, -1), minutes: 30 }];

// ตัวอย่างใน contract §2
const SUMMARY_EXAMPLE = {
  summary: {
    from: '2026-01-05',
    to: '2026-01-18',
    status: 'ended',
    days_recorded: 4,
    total_minutes: 150,
    weeks: [
      { week_start: '2026-01-05', days_recorded: 2, total_minutes: 75 },
      { week_start: '2026-01-12', days_recorded: 2, total_minutes: 75 },
    ],
  },
};
const SUMMARY_FILTERED = {
  summary: {
    from: '2026-01-12',
    to: '2026-01-18',
    status: 'ended',
    days_recorded: 2,
    total_minutes: 75,
    weeks: [{ week_start: '2026-01-12', days_recorded: 2, total_minutes: 75 }],
  },
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/goals/5']}>
      <Routes>
        <Route path="/goals/:id" element={<GoalDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

function setup() {
  goalApi.getGoal.mockResolvedValue({ goal });
  goalApi.getGoalProgress.mockResolvedValue({
    progress: { total_minutes: 30, target_minutes: 600, percent: 5 },
  });
  goalApi.getGoalEntries.mockResolvedValue({ entries });
  goalApi.getGoalStreak.mockResolvedValue({ streak: { current_days: 1, longest_days: 1 } });
  tplApi.getTemplates.mockResolvedValue({ templates: [template] });
}

async function loaded() {
  await waitFor(() => expect(screen.getByTestId('entries-table')).toBeInTheDocument());
}

// ตารางรายสัปดาห์คือตารางที่มีหัวคอลัมน์ "Week of"
function weekRows() {
  const table = screen.getByRole('columnheader', { name: 'Week of' }).closest('table');
  return within(table).getAllByRole('row').slice(1); // ตัดแถวหัวตาราง
}

const lastSummaryCall = () => goalApi.getGoalSummary.mock.calls.at(-1);

function badRequest(fields) {
  const err = new Error('Bad Request');
  err.status = 400;
  err.data = { error: 'Bad Request', fields };
  return err;
}

describe('TEST-F14-10 (UI) — summary card on goal detail page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('10a: shows status, days, minutes and one row per week from the API, with From/To filled in', async () => {
    setup();
    goalApi.getGoalSummary.mockResolvedValue(SUMMARY_EXAMPLE);
    renderPage();
    await loaded();

    await waitFor(() => expect(screen.getByTestId('summary-status')).toHaveTextContent('Ended'));
    expect(screen.getByTestId('summary-days')).toHaveTextContent('4');
    expect(screen.getByTestId('summary-minutes')).toHaveTextContent('150');
    const rows = weekRows();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('2026-01-05');
    expect(rows[1]).toHaveTextContent('2026-01-12');
    expect(screen.getByLabelText('From')).toHaveValue('2026-01-05');
    expect(screen.getByLabelText('To')).toHaveValue('2026-01-18');
    expect(goalApi.getGoalSummary.mock.calls[0][0]).toBe('5');
  });

  it('10b: Apply sends the chosen range and shows the new values; Reset asks for the default range', async () => {
    setup();
    goalApi.getGoalSummary
      .mockResolvedValueOnce(SUMMARY_EXAMPLE)
      .mockResolvedValueOnce(SUMMARY_FILTERED)
      .mockResolvedValue(SUMMARY_EXAMPLE);
    renderPage();
    await loaded();
    await waitFor(() => expect(screen.getByTestId('summary-days')).toHaveTextContent('4'));
    const user = userEvent.setup();

    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-01-12' } });
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    await waitFor(() => expect(screen.getByTestId('summary-days')).toHaveTextContent('2'));
    expect(lastSummaryCall()).toEqual(['5', { from: '2026-01-12', to: '2026-01-18' }]);
    expect(screen.getByTestId('summary-minutes')).toHaveTextContent('75');
    expect(weekRows()).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Reset' }));

    await waitFor(() => expect(screen.getByTestId('summary-days')).toHaveTextContent('4'));
    const [goalId, opts] = lastSummaryCall();
    expect(goalId).toBe('5');
    expect(opts?.from).toBeUndefined();
    expect(opts?.to).toBeUndefined();
  });

  it('10c: a 400 "before from" shows the translated message and keeps the previous summary', async () => {
    setup();
    goalApi.getGoalSummary
      .mockResolvedValueOnce(SUMMARY_EXAMPLE)
      .mockRejectedValueOnce(badRequest({ to: 'before from' }));
    renderPage();
    await loaded();
    await waitFor(() => expect(screen.getByTestId('summary-days')).toHaveTextContent('4'));
    const user = userEvent.setup();

    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-01-20' } });
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(await screen.findByText('End date must be on or after the start date.')).toBeInTheDocument();
    expect(screen.queryByText('before from')).not.toBeInTheDocument();
    expect(screen.getByTestId('summary-days')).toHaveTextContent('4');
    expect(screen.getByTestId('summary-minutes')).toHaveTextContent('150');
  });

  it('10d: when the summary request fails the card says "Summary is unavailable." and the rest of the page works', async () => {
    setup();
    goalApi.getGoalSummary.mockRejectedValue(Object.assign(new Error('boom'), { status: 500 }));
    renderPage();
    await loaded();

    expect(await screen.findByText('Summary is unavailable.')).toBeInTheDocument();
    expect(screen.getByTestId('progress-percent')).toHaveTextContent('5%');
    expect(screen.getByTestId('entries-table')).toBeInTheDocument();
  });

  it('10e: recording an entry reloads the summary with the range that is currently filtered', async () => {
    setup();
    goalApi.getGoalSummary.mockResolvedValueOnce(SUMMARY_EXAMPLE).mockResolvedValue(SUMMARY_FILTERED);
    goalApi.createGoalEntry.mockResolvedValue({ entry: { id: 2, entry_date: TODAY, minutes: 30 } });
    renderPage();
    await loaded();
    await waitFor(() => expect(screen.getByTestId('summary-days')).toHaveTextContent('4'));
    const user = userEvent.setup();

    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-01-12' } });
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(screen.getByTestId('summary-days')).toHaveTextContent('2'));
    const callsBefore = goalApi.getGoalSummary.mock.calls.length;

    await user.clear(screen.getByLabelText('Minutes Studied'));
    await user.type(screen.getByLabelText('Minutes Studied'), '30');
    await user.click(screen.getByTestId('record-entry-btn'));

    await waitFor(() => expect(goalApi.getGoalSummary.mock.calls.length).toBeGreaterThan(callsBefore));
    expect(lastSummaryCall()).toEqual(['5', { from: '2026-01-12', to: '2026-01-18' }]);
  });
});
