import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { GoalDetailPage } from '../pages/GoalDetailPage';
import * as tplApi from '../api/templates';
import * as goalApi from '../api/goals';

// F-15 UI (AC-F15-10, S-5, S-8, S-15): การ์ด "Reminders" ในหน้ารายละเอียด goal
// Contract: docs/sprints/sprint-3/F-15-reminders.md (v1.0) TEST-F15-12a ถึง 12h
// (TEST-F15-13 เป็น manual demo พร้อม screenshot)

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
  getGoalReminders: vi.fn(),
  createGoalReminder: vi.fn(),
  deleteGoalReminder: vi.fn(),
}));

const todayBkk = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());

function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

const TODAY = todayBkk();
const template = { id: 10, name: 'Reading', unit: 'minutes', min_value: 10, max_value: 120, is_archived: false };
const activeGoal = {
  id: 5,
  template_id: 10,
  status: 'active',
  start_date: addDays(TODAY, -10),
  end_date: addDays(TODAY, 29),
  target_minutes: 600,
};
const endedGoal = { ...activeGoal, status: 'ended', end_date: addDays(TODAY, -1) };
const entries = [{ id: 1, entry_date: addDays(TODAY, -1), minutes: 30 }];

const MON_0800 = { id: 3, day_of_week: 1, time: '08:00' };
const SAT_0900 = { id: 4, day_of_week: 6, time: '09:00' };
const TUE_0730 = { id: 7, day_of_week: 2, time: '07:30' };

const NOTE = 'Reminders are shown here only. No messages are sent.';
const MSG_409 = 'This reminder already exists, or the goal has ended.';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/goals/5']}>
      <Routes>
        <Route path="/goals/:id" element={<GoalDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

function setup(goal = activeGoal) {
  goalApi.getGoal.mockResolvedValue({ goal });
  goalApi.getGoalProgress.mockResolvedValue({
    progress: { total_minutes: 30, target_minutes: 600, percent: 5 },
  });
  goalApi.getGoalEntries.mockResolvedValue({ entries });
  goalApi.getGoalStreak.mockResolvedValue({ streak: { current_days: 1, longest_days: 1 } });
  goalApi.getGoalSummary.mockResolvedValue({
    summary: { from: goal.start_date, to: TODAY, status: goal.status, days_recorded: 1, total_minutes: 30, weeks: [] },
  });
  tplApi.getTemplates.mockResolvedValue({ templates: [template] });
}

async function loaded() {
  await waitFor(() => expect(screen.getByTestId('entries-table')).toBeInTheDocument());
}

function apiError(status, data = {}) {
  return Object.assign(new Error(data.error || 'Request failed'), { status, data });
}

describe('TEST-F15-12 (UI) — reminders card on goal detail page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('12a: lists reminders as "Mon 08:00" before "Sat 09:00" with the shown-only note', async () => {
    setup();
    goalApi.getGoalReminders.mockResolvedValue({ reminders: [MON_0800, SAT_0900] });
    renderPage();
    await loaded();

    const mon = await screen.findByText('Mon 08:00');
    const sat = screen.getByText('Sat 09:00');
    expect(mon.compareDocumentPosition(sat) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText(NOTE)).toBeInTheDocument();
    expect(goalApi.getGoalReminders.mock.calls[0][0]).toBe('5');
  });

  it('12b: an empty list shows "No reminders yet."', async () => {
    setup();
    goalApi.getGoalReminders.mockResolvedValue({ reminders: [] });
    renderPage();
    await loaded();

    expect(await screen.findByText('No reminders yet.')).toBeInTheDocument();
  });

  it('12c: choosing Tuesday 07:30 and pressing "Add reminder" sends it and shows "Tue 07:30" without a reload', async () => {
    setup();
    goalApi.getGoalReminders
      .mockResolvedValueOnce({ reminders: [] })
      .mockResolvedValue({ reminders: [TUE_0730] });
    goalApi.createGoalReminder.mockResolvedValue({ reminder: TUE_0730 });
    renderPage();
    await loaded();
    await screen.findByText('No reminders yet.');
    const user = userEvent.setup();

    await user.selectOptions(screen.getByLabelText('Reminder day'), 'Tuesday');
    fireEvent.change(screen.getByLabelText('Reminder time'), { target: { value: '07:30' } });
    await user.click(screen.getByRole('button', { name: 'Add reminder' }));

    expect(await screen.findByText('Tue 07:30')).toBeInTheDocument();
    expect(goalApi.createGoalReminder).toHaveBeenCalledTimes(1);
    expect(goalApi.createGoalReminder).toHaveBeenCalledWith('5', { day_of_week: 2, time: '07:30' });
    expect(goalApi.getGoal).toHaveBeenCalledTimes(1); // ไม่ reload ทั้งหน้า
  });

  it('12d: a 400 on time shows "Enter a time as HH:MM (24-hour)." and keeps the current list', async () => {
    setup();
    goalApi.getGoalReminders.mockResolvedValue({ reminders: [MON_0800] });
    goalApi.createGoalReminder.mockRejectedValue(
      apiError(400, { error: 'Bad Request', fields: { time: 'HH:MM (24-hour) required' } })
    );
    renderPage();
    await loaded();
    await screen.findByText('Mon 08:00');
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Add reminder' }));

    expect(await screen.findByText('Enter a time as HH:MM (24-hour).')).toBeInTheDocument();
    expect(screen.queryByText('HH:MM (24-hour) required')).not.toBeInTheDocument();
    expect(screen.getByText('Mon 08:00')).toBeInTheDocument();
  });

  it('12e: a 409 shows the duplicate/ended message and reloads the list', async () => {
    setup();
    goalApi.getGoalReminders.mockResolvedValue({ reminders: [MON_0800] });
    goalApi.createGoalReminder.mockRejectedValue(apiError(409, { error: 'Conflict' }));
    renderPage();
    await loaded();
    await screen.findByText('Mon 08:00');
    const callsBefore = goalApi.getGoalReminders.mock.calls.length;
    const user = userEvent.setup();

    fireEvent.change(screen.getByLabelText('Reminder time'), { target: { value: '08:00' } });
    await user.click(screen.getByRole('button', { name: 'Add reminder' }));

    expect(await screen.findByText(MSG_409)).toBeInTheDocument();
    await waitFor(() => expect(goalApi.getGoalReminders.mock.calls.length).toBeGreaterThan(callsBefore));
  });

  it('12f: "Remove reminder Mon 08:00" deletes without asking to confirm and the row goes away', async () => {
    setup();
    goalApi.getGoalReminders
      .mockResolvedValueOnce({ reminders: [MON_0800, SAT_0900] })
      .mockResolvedValue({ reminders: [SAT_0900] });
    goalApi.deleteGoalReminder.mockResolvedValue(null);
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage();
    await loaded();
    await screen.findByText('Mon 08:00');
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Remove reminder Mon 08:00' }));

    await waitFor(() => expect(screen.queryByText('Mon 08:00')).not.toBeInTheDocument());
    expect(goalApi.deleteGoalReminder).toHaveBeenCalledWith('5', 3);
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByText('Sat 09:00')).toBeInTheDocument();
  });

  it('12g: an ended goal shows the list but no add form and no Remove buttons', async () => {
    setup(endedGoal);
    goalApi.getGoalReminders.mockResolvedValue({ reminders: [MON_0800] });
    renderPage();
    await loaded();

    expect(await screen.findByText('Mon 08:00')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add reminder' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Reminder day')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Reminder time')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Remove/ })).not.toBeInTheDocument();
  });

  it('12h: when loading reminders fails the card says so and progress and entries still show', async () => {
    setup();
    goalApi.getGoalReminders.mockRejectedValue(apiError(500, { error: 'Internal Server Error' }));
    renderPage();
    await loaded();

    expect(await screen.findByText('Reminders could not be loaded.')).toBeInTheDocument();
    expect(screen.getByTestId('progress-percent')).toHaveTextContent('5%');
    expect(screen.getByTestId('entries-table')).toBeInTheDocument();
  });
});
