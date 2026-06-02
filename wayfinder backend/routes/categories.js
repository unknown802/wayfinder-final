const express = require('express');
const router = express.Router();
const { getCategories, createCategory, updateCategory, deleteCategory } = require('../controllers/categoriesController');

// GET /categories
router.get('/', getCategories);

// POST /categories
router.post('/', createCategory);

// PUT /categories/:id
router.put('/:id', updateCategory);

// DELETE /categories/:id
router.delete('/:id', deleteCategory);

module.exports = router;
