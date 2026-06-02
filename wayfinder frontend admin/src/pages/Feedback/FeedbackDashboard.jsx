import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, AlertTriangle, Star, Route, 
  Trash2, CheckCircle, ExternalLink, Filter, TrendingDown
} from 'lucide-react';
import { feedbackApi } from '../../services/feedbackApi';
import StatsCard from '../../components/StatsCard';
import './FeedbackDashboard.css';

export default function FeedbackDashboard() {
  const [feedback, setFeedback] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterRating, setFilterRating] = useState('');
  const [filterLow, setFilterLow] = useState(false);
  const [filterHasFeedback, setFilterHasFeedback] = useState(false);

  useEffect(() => {
    fetchData();
  }, [filterRating, filterLow, filterHasFeedback]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const filters = {};
      if (filterRating) filters.rating = filterRating;
      if (filterLow) filters.lowRatings = true;
      if (filterHasFeedback) filters.hasFeedback = true;

      const [fbRes, statRes] = await Promise.all([
        feedbackApi.getFeedback(filters),
        feedbackApi.getAnalytics()
      ]);

      setFeedback(fbRes.data);
      setAnalytics(statRes.data);
    } catch (err) {
      console.error('Failed to load feedback data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkReviewed = async (id, currentStatus) => {
    try {
      await feedbackApi.markReviewed(id, !currentStatus);
      fetchData();
    } catch (err) {
      console.error('Failed to update review status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this feedback?')) return;
    try {
      await feedbackApi.deleteFeedback(id);
      fetchData();
    } catch (err) {
      console.error('Failed to delete feedback');
    }
  };

  const renderStars = (rating) => {
    return (
      <div className="rating-stars">
        {[1, 2, 3, 4, 5].map(n => (
          <Star key={n} size={14} className={n <= rating ? 'star-filled' : 'star-empty'} fill={n <= rating ? 'currentColor' : 'none'} />
        ))}
      </div>
    );
  };

  return (
    <div className="feedback-dashboard">
      <div className="dashboard-header">
        <h1 className="page-title">Feedback Management</h1>
        <p className="page-subtitle">Monitor and review user routing feedback</p>
      </div>

      {/* Stats Row */}
      <div className="stats-grid-5" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <StatsCard 
          label="Total Feedback" 
          value={loading ? '...' : analytics?.total} 
          change="—" 
          icon={MessageSquare} 
        />
        <StatsCard 
          label="Average Rating" 
          value={loading ? '...' : (analytics?.average_rating?.toFixed(1) + ' / 5.0')} 
          change="—" 
          icon={Star} 
        />
        <StatsCard 
          label="5-Star Ratings" 
          value={loading ? '...' : (analytics?.distribution['5'] || 0)} 
          change="—" 
          icon={Star} 
        />
        <StatsCard 
          label="Low Ratings (1-2)" 
          value={loading ? '...' : ((analytics?.distribution['1'] || 0) + (analytics?.distribution['2'] || 0))} 
          change="Requires Review" 
          icon={AlertTriangle} 
        />
      </div>

      <div className="feedback-grid">
        {/* Left: Feedback Table */}
        <div className="feedback-table-wrapper">
          <div className="feedback-table-header">
            <h3>Recent Feedback</h3>
            <div className="feedback-filters">
              <select value={filterRating} onChange={e => setFilterRating(e.target.value)}>
                <option value="">All Ratings</option>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>
              <select value={filterLow ? 'true' : 'false'} onChange={e => setFilterLow(e.target.value === 'true')}>
                <option value="false">All</option>
                <option value="true">Low Ratings (1-2)</option>
              </select>
              <select value={filterHasFeedback ? 'true' : 'false'} onChange={e => setFilterHasFeedback(e.target.value === 'true')}>
                <option value="false">All</option>
                <option value="true">Has Comments</option>
              </select>
            </div>
          </div>
          
          <div style={{ overflowX: 'auto' }}>
            <table className="feedback-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Route</th>
                  <th>Rating</th>
                  <th>Feedback</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {feedback.map(fb => (
                  <tr key={fb.id} className={(!fb.is_reviewed && fb.rating <= 2) ? 'requires-review' : ''}>
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {new Date(fb.created_at).toLocaleDateString()}
                    </td>
                    <td>
                      <div className="route-info">
                        <span className="route-path">{fb.source_location} <Route size={12}/> {fb.destination_location}</span>
                        {(fb.route_distance || fb.route_time_seconds) && (
                          <span className="route-meta">
                            {fb.route_distance}m · {Math.round(fb.route_time_seconds / 60)}min
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {renderStars(fb.rating)}
                      {(!fb.is_reviewed && fb.rating <= 2) && (
                        <div className="requires-review-badge">
                          <AlertTriangle size={10} /> Needs Review
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="feedback-text">
                        {fb.feedback_text ? `"${fb.feedback_text}"` : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </div>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button 
                          className="action-btn view-route" 
                          title="View Route Preview"
                          onClick={() => {
                            // Opens user app preview in new tab
                            const url = `http://localhost:5174/preview`;
                            localStorage.setItem('wayfinder-source', fb.source_location);
                            localStorage.setItem('wayfinder-destination', fb.destination_location);
                            window.open(url, '_blank');
                          }}
                        >
                          <ExternalLink size={16} />
                        </button>
                        <button 
                          className="action-btn review" 
                          title={fb.is_reviewed ? "Mark Unreviewed" : "Mark Reviewed"}
                          onClick={() => handleMarkReviewed(fb.id, fb.is_reviewed)}
                        >
                          {fb.is_reviewed ? <CheckCircle size={16} fill="#22c55e" color="white" /> : <CheckCircle size={16} />}
                        </button>
                        <button 
                          className="action-btn delete" 
                          title="Delete Spam"
                          onClick={() => handleDelete(fb.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {feedback.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      No feedback found matching the criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Analytics Panel */}
        <div className="card">
          <div className="card-header">
            <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <TrendingDown size={18} color="#ef4444" />
              Most Complained Routes
            </span>
          </div>
          <div className="card-body">
            <div className="analytics-list">
              {(analytics?.most_complained || []).map((route, idx) => (
                <div key={idx} className="analytics-item">
                  <div className="analytics-item-info">
                    <span className="analytics-item-name">{route.source_location} → {route.destination_location}</span>
                    <span className="analytics-item-sub">Consistently rated 1-2 stars</span>
                  </div>
                  <span className="analytics-item-value">{route.complaints_count}</span>
                </div>
              ))}
              {(!analytics?.most_complained || analytics.most_complained.length === 0) && (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No complaints registered yet. Great job!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
