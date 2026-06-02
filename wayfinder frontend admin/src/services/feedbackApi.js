const API_BASE_URL = 'http://localhost:5000/api';

export const feedbackApi = {
  getFeedback: async (filters = {}) => {
    try {
      const params = new URLSearchParams();
      if (filters.rating) params.append('rating', filters.rating);
      if (filters.lowRatings) params.append('lowRatings', 'true');
      if (filters.hasFeedback) params.append('hasFeedback', 'true');
      if (filters.source) params.append('source', filters.source);
      if (filters.destination) params.append('destination', filters.destination);
      
      const response = await fetch(`${API_BASE_URL}/feedback?${params.toString()}`);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.error('Error fetching feedback:', error);
      throw error;
    }
  },

  getAnalytics: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/feedback/analytics`);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.error('Error fetching feedback analytics:', error);
      throw error;
    }
  },

  markReviewed: async (id, isReviewed) => {
    try {
      const response = await fetch(`${API_BASE_URL}/feedback/${id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_reviewed: isReviewed })
      });
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.error('Error marking feedback reviewed:', error);
      throw error;
    }
  },

  deleteFeedback: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/feedback/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.error('Error deleting feedback:', error);
      throw error;
    }
  }
};
