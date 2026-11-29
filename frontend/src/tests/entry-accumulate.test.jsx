import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { GoalDetailPage } from '../pages/GoalDetailPage';
import * as tplApi from '../api/templates';
import * as goalApi from '../api/goals';

// Lab 7 #60 (AC-F05-10): ข้อความหลังบันทึกเมื่อสะสมนาที และเมื่อยอดรวมของวันเกินเพดาน
// Contract: docs/sprints/sprint-1/F-05-F-06-entry-progress.md (v1.1) TEST-F05-UI-01, 02, 03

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
  goalApi.getGoalEntries.mockResolvedValue({ entries: [{ id: 1, entry_date: TODAY, minutes: 30 }] });
  goalApi.getGoalStreak.mockResolvedValue({ streak: { current_days: 1, longest_days: 1 } });
  tplApi.getTemplates.mockResolvedValue({ templates: [template] });
}

async function recordMinutes(value) {
  await waitFor(() => expect(screen.getByTestId('entries-table')).toBeInTheDocument());
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText('Minutes Studied'));
  await user.type(screen.getByLabelText('Minutes Studied'), String(value));
  await user.click(screen.getByTestId('record-entry-btn'));
}

describe('TEST-F05-UI (Lab 7) — accumulate minutes on the same day', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('UI-01: adding to an existing day shows the new total for that day', async () => {
    setup();
    goalApi.createGoalEntry.mockResolvedValue({ entry: { id: 1, entry_date: TODAY, minutes: 50 } });
    renderPage();

    await recordMinutes(20);

    expect(await screen.findByText(`Added 20 min. Total for ${TODAY} is now 50 min.`)).toBeInTheDocument();
    expect(screen.queryByText('Habit entry recorded successfully!')).not.toBeInTheDocument();
  });

  it('UI-02: a daily total over the template max shows the limit under the minutes field', async () => {
    setup();
    const err = new Error('Bad Request');
    err.status = 400;
    err.data = { error: 'Bad Request', fields: { minutes: 'daily total exceeds template max' } };
    goalApi.createGoalEntry.mockRejectedValue(err);
    renderPage();

    await recordMinutes(100);

    expect(await screen.findByText('The total for one day cannot exceed 120 minutes.')).toBeInTheDocument();
  });

  it('UI-03: a new day still shows the original success message', async () => {
    setup();
    goalApi.createGoalEntry.mockResolvedValue({ entry: { id: 2, entry_date: TODAY, minutes: 20 } });
    renderPage();

    await recordMinutes(20);

    expect(await screen.findByText('Habit entry recorded successfully!')).toBeInTheDocument();
    expect(screen.queryByText(/^Added /)).not.toBeInTheDocument();
  });
});
