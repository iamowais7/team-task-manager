const router = require('express').Router();
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const c = require('../controllers/taskController');

router.use(auth);

router.get('/my', c.getMy);
router.get('/project/:projectId', c.getByProject);
router.post('/project/:projectId', [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH']).withMessage('Invalid priority'),
  body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE']).withMessage('Invalid status'),
  body('dueDate').optional().isISO8601().withMessage('Invalid date format'),
], c.create);
router.put('/:id', [
  body('title').optional().trim().notEmpty(),
  body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH']),
  body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE']),
  body('dueDate').optional({ nullable: true }).isISO8601(),
], c.update);
router.delete('/:id', c.remove);

module.exports = router;
