import { Router } from 'express';
import { authenticate } from '../middleware/auth.ts';
import {
  createProjectController,
  getProjectController,
  getAllProjectsController,
  getUserProjectsController,
  addTeamMemberController,
  approveMemberController,
  searchProjectsController,
  requestCollaborationController,
} from '../controllers/ProjectController.ts';

const router = Router();

router.post('/', authenticate, createProjectController);
// GET /projects/search — must come BEFORE /:projectId route to avoid matching :projectId
router.get('/search', authenticate, searchProjectsController);
router.get('/mine', authenticate, getUserProjectsController);
// GET /projects — return all public projects (for feed/browse)
router.get('/', authenticate, getAllProjectsController);
router.get('/:projectId', authenticate, getProjectController);
router.post('/:projectId/team', authenticate, addTeamMemberController);
router.post('/:projectId/collaborate', authenticate, requestCollaborationController);
router.post('/:projectId/approve', authenticate, approveMemberController);

export default router;
