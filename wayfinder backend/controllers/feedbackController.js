const { pool } = require('../db');

// 1. Submit Feedback
exports.submitFeedback = async (req, res) => {
  try {
    const { source, destination, rating, feedback_text, route_distance, route_time_seconds } = req.body;

    if (!source || !destination || !rating) {
      return res.status(400).json({ success: false, message: 'Source, destination, and rating are required.' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
    }

    const query = `
      INSERT INTO navigation_feedback 
        (source_location, destination_location, rating, feedback_text, route_distance, route_time_seconds)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `;
    const values = [source, destination, rating, feedback_text || null, route_distance || null, route_time_seconds || null];

    const result = await pool.query(query, values);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error('Error submitting feedback:', err);
    res.status(500).json({ success: false, message: 'Server error while submitting feedback.' });
  }
};

// 2. Get Feedback (with filters)
exports.getFeedback = async (req, res) => {
  try {
    const { rating, startDate, endDate, source, destination, hasFeedback, lowRatings } = req.query;

    let query = `SELECT * FROM navigation_feedback WHERE 1=1`;
    const values = [];
    let idx = 1;

    if (rating) {
      query += ` AND rating = $${idx++}`;
      values.push(parseInt(rating, 10));
    }
    if (lowRatings === 'true') {
      query += ` AND rating <= 2`;
    }
    if (startDate) {
      query += ` AND created_at >= $${idx++}`;
      values.push(startDate);
    }
    if (endDate) {
      query += ` AND created_at <= $${idx++}`;
      values.push(endDate);
    }
    if (source) {
      query += ` AND source_location ILIKE $${idx++}`;
      values.push(`%${source}%`);
    }
    if (destination) {
      query += ` AND destination_location ILIKE $${idx++}`;
      values.push(`%${destination}%`);
    }
    if (hasFeedback === 'true') {
      query += ` AND feedback_text IS NOT NULL AND feedback_text != ''`;
    }

    // Default sort: Newest feedback first
    query += ` ORDER BY created_at DESC`;

    const result = await pool.query(query, values);
    res.status(200).json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Error fetching feedback:', err);
    res.status(500).json({ success: false, message: 'Server error while fetching feedback.' });
  }
};

// 3. Mark Reviewed
exports.markReviewed = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_reviewed } = req.body;

    const query = `
      UPDATE navigation_feedback 
      SET is_reviewed = $1 
      WHERE id = $2 
      RETURNING *;
    `;
    const result = await pool.query(query, [is_reviewed, id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Feedback not found.' });
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error('Error updating feedback:', err);
    res.status(500).json({ success: false, message: 'Server error while updating feedback.' });
  }
};

// 4. Delete Feedback (Spam)
exports.deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`DELETE FROM navigation_feedback WHERE id = $1 RETURNING id;`, [id]);
    
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Feedback not found.' });
    }
    
    res.status(200).json({ success: true, message: 'Feedback deleted.' });
  } catch (err) {
    console.error('Error deleting feedback:', err);
    res.status(500).json({ success: false, message: 'Server error while deleting feedback.' });
  }
};

// 5. Get Analytics
exports.getAnalytics = async (req, res) => {
  try {
    const totalQuery = `SELECT COUNT(*) as total, AVG(rating) as avg_rating FROM navigation_feedback;`;
    const distributionQuery = `
      SELECT rating, COUNT(*) as count 
      FROM navigation_feedback 
      GROUP BY rating 
      ORDER BY rating DESC;
    `;

    // Most frequently rated routes
    const mostFreqQuery = `
      SELECT source_location, destination_location, COUNT(*) as count, AVG(rating) as avg_rating
      FROM navigation_feedback
      GROUP BY source_location, destination_location
      ORDER BY count DESC
      LIMIT 5;
    `;

    // Highest rated routes
    const highestRatedQuery = `
      SELECT source_location, destination_location, COUNT(*) as count, AVG(rating) as avg_rating
      FROM navigation_feedback
      GROUP BY source_location, destination_location
      HAVING COUNT(*) > 1
      ORDER BY avg_rating DESC
      LIMIT 5;
    `;

    // Lowest rated routes
    const lowestRatedQuery = `
      SELECT source_location, destination_location, COUNT(*) as count, AVG(rating) as avg_rating
      FROM navigation_feedback
      GROUP BY source_location, destination_location
      HAVING COUNT(*) > 1
      ORDER BY avg_rating ASC
      LIMIT 5;
    `;

    // Most Complained Routes (most 1-2 star ratings)
    const mostComplainedQuery = `
      SELECT source_location, destination_location, COUNT(*) as complaints_count
      FROM navigation_feedback
      WHERE rating <= 2
      GROUP BY source_location, destination_location
      ORDER BY complaints_count DESC
      LIMIT 5;
    `;

    const [totalRes, distRes, freqRes, highRes, lowRes, complainRes] = await Promise.all([
      pool.query(totalQuery),
      pool.query(distributionQuery),
      pool.query(mostFreqQuery),
      pool.query(highestRatedQuery),
      pool.query(lowestRatedQuery),
      pool.query(mostComplainedQuery)
    ]);

    const stats = {
      total: parseInt(totalRes.rows[0].total, 10),
      average_rating: parseFloat(totalRes.rows[0].avg_rating) || 0,
      distribution: {
        5: 0, 4: 0, 3: 0, 2: 0, 1: 0
      },
      most_frequent: freqRes.rows,
      highest_rated: highRes.rows,
      lowest_rated: lowRes.rows,
      most_complained: complainRes.rows
    };

    // Populate distribution array
    distRes.rows.forEach(row => {
      stats.distribution[row.rating] = parseInt(row.count, 10);
    });

    res.status(200).json({ success: true, data: stats });
  } catch (err) {
    console.error('Error fetching analytics:', err);
    res.status(500).json({ success: false, message: 'Server error while fetching analytics.' });
  }
};
