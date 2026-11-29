import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { GoalDetailPage } from '../pages/GoalDetailPage';
import * as tplApi from '../api/templates';
import * as goalApi from '../api/goals';

// F-13 UI (AC-F13-08, S-12): Current streak / Longest streak ในการ์ด Overall Progress
// Contract: docs/sprints/sprint-3/F-13-streak.md (v1.1) TEST-F13-10a, 10b, 10c

vi.mock('../api/templates', () => ({
  getTemplates: vi.fn(),
  createTemplate: vi.fn(),
}));

vi.mock('../api/goals', () => ({
  getGoals: vi.fn(),
  getGoal: vi.fn(),
  createGoal: vi.fn(),
  getGoalProgress: vi.fn(),
  getGoalEntries: vi.fn(),
  createGoalEntry: vi.fn(),
  updateGoalEntry: vi.fn(),
  deleteGoalEntry: vi.fn(),
  getGoalStreak: vi.fn(),
}));

const todayBkk = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());

function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

const TODAY = todayBkk();
const template = { id: 10, name: 'Reading', unit: 'minutes', min_value: 10, max_value: 120, is_archived: false };
const goal = {
  id: 5,
  template_id: 10,
  status: 'active',
  start_date: addDays(TODAY, -10),
  end_date: addDays(TODAY, 29),
  target_minutes: 600,
};
const entries = [{ id: 1, entry_date: addDays(TODAY, -1), minutes: 30 }];

const streakOf = (current_days, longest_days) => ({ streak: { current_days, longest_days } });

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
  tplApi.getTemplates.mockResolvedValue({ templates: [template] });
}

async function loaded() {
  await waitFor(() => expect(screen.getByTestId('entries-table')).toBeInTheDocument());
}

describe('TEST-F13-10 (UI) — streak on goal detail page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('10a: shows "1 day" and "5 days" from the API', async () => {
    setup();
    goalApi.getGoalStreak.mockResolvedValue(streakOf(1, 5));
    renderPage();
    await loaded();

    await waitFor(() => expect(screen.getByTestId('current-streak')).toHaveTextContent('1 day'));
    expect(screen.getByTestId('current-streak')).not.toHaveTextContent('1 days');
    expect(screen.getByTestId('longest-streak')).toHaveTextContent('5 days');
    expect(goalApi.getGoalStreak).toHaveBeenCalledWith('5');
  });

  it('10a (0): shows "0 days" when there is no streak', async () => {
    setup();
    goalApi.getGoalStreak.mockResolvedValue(streakOf(0, 0));
    renderPage();
    await loaded();

    await waitFor(() => expect(screen.getByTestId('current-streak')).toHaveTextContent('0 days'));
    expect(screen.getByTestId('longest-streak')).toHaveTextContent('0 days');
  });

  it('10b: recording an entry reloads the streak without a page reload', async () => {
    setup();
    goalApi.getGoalStreak.mockResolvedValueOnce(streakOf(0, 2)).mockResolvedValue(streakOf(1, 2));
    goalApi.createGoalEntry.mockResolvedValue({ entry: { id: 2, entry_date: TODAY, minutes: 30 } });
    renderPage();
    await loaded();
    await waitFor(() => expect(screen.getByTestId('current-streak')).toHaveTextContent('0 days'));
    const callsBefore = goalApi.getGoalStreak.mock.calls.length;
    const user = userEvent.setup();

    await user.clear(screen.getByLabelText('Minutes Studied'));
    await user.type(screen.getByLabelText('Minutes Studied'), '30');
    await user.click(screen.getByTestId('record-entry-btn'));

    await waitFor(() => expect(screen.getByTestId('current-streak')).toHaveTextContent('1 day'));
    expect(goalApi.getGoalStreak.mock.calls.length).toBeGreaterThan(callsBefore);
  });

  it('10c: when the streak request fails both fields show "–" and the rest of the page works', async () => {
    setup();
    goalApi.getGoalStreak.mockRejectedValue(new Error('boom'));
    renderPage();
    await loaded();

    await waitFor(() => expect(screen.getByTestId('current-streak')).toHaveTextContent('–'));
    expect(screen.getByTestId('longest-streak')).toHaveTextContent('–');
    expect(screen.getByTestId('progress-percent')).toHaveTextContent('5%');
    expect(screen.getByTestId('entries-table')).toBeInTheDocument();
  });
});
