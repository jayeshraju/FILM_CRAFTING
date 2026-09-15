import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  createProjectController,
  getProjectController,
  getAllProjectsController,
  getUserProjectsController,
  addTeamMemberController,
  approveMemberController,
  denyMemberController,
  getPendingRequestsController,
  getProjectWorkspaceController,
  searchProjectsController,
  requestCollaborationController,
  respondToCollabRequestController,
  getProjectChatController,
} from '../controllers/ProjectController.js';
import { createTaskController, getTasksController } from '../controllers/TaskController.js';
import {
  validateCreateProject,
  validateCollaboration,
  validateMemberAction,
  validateCreateTask,
} from '../middleware/validators.js';

const router = Router();

router.post('/', authenticate, ...validateCreateProject, createProjectController);
// GET /projects/search — must come BEFORE /:projectId route to avoid matching :projectId
router.get('/search', authenticate, searchProjectsController);
router.get('/mine', authenticate, getUserProjectsController);
// GET /projects — return all public projects (for feed/browse)
router.get('/', authenticate, getAllProjectsController);
router.get('/:projectId', authenticate, getProjectController);
router.post('/:projectId/team', authenticate, addTeamMemberController);
router.post('/:projectId/collaborate', authenticate, ...validateCollaboration, requestCollaborationController);
router.post('/:projectId/approve', authenticate, ...validateMemberAction, approveMemberController);
router.post('/:projectId/deny', authenticate, ...validateMemberAction, denyMemberController);
router.get('/:projectId/requests', authenticate, getPendingRequestsController);
router.get('/:projectId/workspace', authenticate, getProjectWorkspaceController);

// NEW — host accepts or rejects a pending collab request
router.patch('/:projectId/team/:userId/respond', authenticate, respondToCollabRequestController);
// NEW — get the project's group chat (creator + accepted members only)
router.get('/:projectId/chat', authenticate, getProjectChatController);

// Task routes nested under projects
router.post('/:projectId/tasks', authenticate, ...validateCreateTask, createTaskController);
router.get('/:projectId/tasks', authenticate, getTasksController);

export default router;
