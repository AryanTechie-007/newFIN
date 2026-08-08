// Financial Goals API Service for FinMate AI
import { api } from './api';

function normalizeGoal(g) {
  if (!g) return g;
  const current = g.current ?? g.saved_amount ?? g.savedAmount ?? 0;
  const target = g.target ?? g.target_amount ?? g.targetAmount ?? 0;
  const monthlyAdd = g.monthlyAdd ?? g.monthly_allocation ?? g.monthlyAllocation ?? 0;
  return {
    ...g,
    current,
    saved_amount: current,
    savedAmount: current,
    target,
    target_amount: target,
    targetAmount: target,
    monthlyAdd,
    monthly_allocation: monthlyAdd,
    monthlyAllocation: monthlyAdd,
  };
}

export const goalService = {
  /**
   * Fetch user financial goals
   * GET /api/goals
   */
  async getGoals() {
    try {
      const response = await api.get('/goals');
      const rawList = Array.isArray(response) ? response : (response.goals || []);
      return {
        success: true,
        goals: rawList.map(normalizeGoal),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        goals: [],
      };
    }
  },

  /**
   * Create a new savings goal
   * POST /api/goals
   */
  async createGoal(goalData) {
    const payload = {
      ...goalData,
      targetAmount: goalData.targetAmount ?? goalData.target,
      monthlyAllocation: goalData.monthlyAllocation ?? goalData.monthlyAdd,
    };
    try {
      const response = await api.post('/goals', payload);
      const resGoal = response.goal || response;
      return {
        success: true,
        goal: normalizeGoal(resGoal),
      };
    } catch (error) {
      console.warn('Backend createGoal error, using local fallback:', error.message);
      return {
        success: true,
        goal: normalizeGoal({ ...goalData, id: goalData.id || `goal-${Date.now()}` }),
        isFallback: true,
      };
    }
  },

  /**
   * Update an existing goal / add money
   * PUT /api/goals/:id
   */
  async updateGoal(goalId, goalData) {
    const payload = {
      ...goalData,
      targetAmount: goalData.targetAmount ?? goalData.target,
      monthlyAllocation: goalData.monthlyAllocation ?? goalData.monthlyAdd,
    };
    try {
      const response = await api.put(`/goals/${goalId}`, payload);
      return {
        success: true,
        goal: normalizeGoal(response.goal || response),
      };
    } catch (error) {
      console.warn(`Backend updateGoal ${goalId} error:`, error.message);
      return {
        success: true,
        goal: normalizeGoal(goalData),
        isFallback: true,
      };
    }
  },

  /**
   * Delete a goal
   * DELETE /api/goals/:id
   */
  async deleteGoal(goalId) {
    try {
      await api.delete(`/goals/${goalId}`);
      return { success: true };
    } catch (error) {
      console.warn(`Backend deleteGoal ${goalId} error:`, error.message);
      return { success: true, isFallback: true };
    }
  },
};
