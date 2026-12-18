import { Router } from 'express';
import {
  listApplications,
  getStats,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
} from '../controllers/applicationController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createApplicationSchema,
  updateApplicationSchema,
  listQuerySchema,
  idParamSchema,
} from '../validators/applicationSchemas.js';

const router = Router();

// Every route below needs a logged-in user.
router.use(requireAuth);

router.get('/', validate(listQuerySchema, 'query'), listApplications);
router.post('/', validate(createApplicationSchema), createApplication);
// '/stats' is declared before '/:id' so "stats" is not treated as an id.
router.get('/stats', getStats);
router.get('/:id', validate(idParamSchema, 'params'), getApplication);
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateApplicationSchema), updateApplication);
router.delete('/:id', validate(idParamSchema, 'params'), deleteApplication);

export default router;
