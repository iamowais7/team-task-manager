const router = require('express').Router();
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const c = require('../controllers/projectController');

router.use(auth);

router.get('/', c.getAll);
router.post('/', [body('name').trim().notEmpty().withMessage('Project name is required')], c.create);
router.get('/:id', c.getOne);
router.put('/:id', [body('name').optional().trim().notEmpty()], c.update);
router.delete('/:id', c.remove);
router.get('/:id/members', c.getMembers);
router.post('/:id/members', [body('email').isEmail().withMessage('Valid email required')], c.addMember);
router.delete('/:id/members/:userId', c.removeMember);

module.exports = router;
