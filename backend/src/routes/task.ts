import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { updateTaskController, deleteTaskController } from '../controllers/TaskController.js';
import { validateUpdateTask } from '../middleware/validators.js';

const router = Router();
router.patch('/:taskId', authenticate, ...validateUpdateTask, updateTaskController);
router.delete('/:taskId', authenticate, deleteTaskController);
export default router;
