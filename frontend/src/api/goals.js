import { apiClient } from './client';

export async function getGoals() {
  return apiClient('/api/goals', { method: 'GET' });
}

export async function getGoal(id) {
  return apiClient(`/api/goals/${id}`, { method: 'GET' });
}

export async function createGoal(data) {
  return apiClient('/api/goals', {
    method: 'POST',
    body: data,
  });
}

export async function getGoalProgress(goalId) {
  return apiClient(`/api/goals/${goalId}/progress`, { method: 'GET' });
}

// F-13: streak ปัจจุบันและยาวที่สุดของ goal (FR-14)
export async function getGoalStreak(goalId) {
  return apiClient(`/api/goals/${goalId}/streak`, { method: 'GET' });
}

// F-14: สรุปและการกรองตามช่วงวันที่ (FR-15) ส่งเฉพาะ from/to ที่มีค่า
export async function getGoalSummary(goalId, { from, to } = {}) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const qs = params.toString();
  return apiClient(`/api/goals/${goalId}/summary${qs ? `?${qs}` : ''}`, { method: 'GET' });
}

export async function getGoalEntries(goalId) {
  return apiClient(`/api/goals/${goalId}/entries`, { method: 'GET' });
}

export async function createGoalEntry(goalId, data) {
  return apiClient(`/api/goals/${goalId}/entries`, {
    method: 'POST',
    body: data,
  });
}


// F-11: แก้ไข minutes / ลบ entry (เฉพาะแถวที่อยู่ในช่วงแก้ได้ — backend ตรวจ S-1 เสมอ)
export async function updateGoalEntry(goalId, entryId, data) {
  return apiClient(`/api/goals/${goalId}/entries/${entryId}`, {
    method: 'PATCH',
    body: data,
  });
}

export async function deleteGoalEntry(goalId, entryId) {
  return apiClient(`/api/goals/${goalId}/entries/${entryId}`, { method: 'DELETE' });
}

// F-10: แก้ target_minutes / end_date ของ goal ที่ยัง active (backend ตรวจ S-1 เสมอ)
export async function updateGoal(goalId, data) {
  return apiClient(`/api/goals/${goalId}`, { method: 'PATCH', body: data });
}

// F-15: ตารางเตือนประจำสัปดาห์ของ goal (FR-16) — เก็บและแสดงเท่านั้น ไม่ส่งข้อความจริง
export async function getGoalReminders(goalId) {
  return apiClient(`/api/goals/${goalId}/reminders`, { method: 'GET' });
}

export async function createGoalReminder(goalId, data) {
  return apiClient(`/api/goals/${goalId}/reminders`, { method: 'POST', body: data });
}

export async function deleteGoalReminder(goalId, reminderId) {
  return apiClient(`/api/goals/${goalId}/reminders/${reminderId}`, { method: 'DELETE' });
}
