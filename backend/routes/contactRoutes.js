const express = require('express');
const router = express.Router();
const { createContact, getContacts, updateContactStatus, deleteContact } = require('../controllers/contactController');
const { protect, authorize } = require('../middlewares/auth');

router.post('/', createContact);
router.get('/', protect, authorize('admin', 'superadmin'), getContacts);
router.patch('/:id', protect, authorize('admin', 'superadmin'), updateContactStatus);
router.delete('/:id', protect, authorize('admin', 'superadmin'), deleteContact);

module.exports = router;
