const express = require('express');
const {
  search,
  matches,
  listMine,
  getOne,
  getSlots,
  createSkill,
  updateSkill,
  deactivateSkill,
} = require('../controllers/skillController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const createSkillSchema = {
  name: { required: true, type: 'string', min: 2, max: 100 },
  category: { required: true, type: 'string', min: 2, max: 60 },
  description: { required: false, type: 'string', max: 600 },
  level: { required: true, type: 'string' },
  basePrice: { required: true, type: 'number' },
  durationMinutes: { required: false, type: 'number' },
};

const updateSkillSchema = {
  name: { required: false, type: 'string', min: 2, max: 100 },
  category: { required: false, type: 'string', min: 2, max: 60 },
  description: { required: false, type: 'string', max: 600 },
  level: { required: false, type: 'string' },
  basePrice: { required: false, type: 'number' },
  durationMinutes: { required: false, type: 'number' },
};

router.use(protect);

router.get('/', search);
router.get('/matches', matches);
router.get('/mine', listMine);
router.get('/:id/slots', getSlots);
router.get('/:id', getOne);
router.post('/', validate(createSkillSchema), createSkill);
router.patch('/:id', validate(updateSkillSchema), updateSkill);
router.delete('/:id', deactivateSkill);

module.exports = router;
