import { Response } from 'express';
import { AuthRequest, asyncHandler } from '../middleware/error.js';
import { Task } from '../models/Task.js';
import { Project } from '../models/Project.js';
import { NotificationService } from '../services/NotificationService.js';
import { sendError, sendSuccess } from '../utils/response.js';

// POST /projects/:projectId/tasks
export const createTaskController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;
  const { title, description, assignee, priority, dueDate } = req.body;
  try {
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json(sendError('Project not found', 404));
    const userId = req.user!.id;
    const isCreator = project.creator.toString() === userId;
    const isAccepted = project.team.some((m: any) => m.userId?.toString() === userId && m.status === 'accepted');
    if (!isCreator && !isAccepted)
      return res.status(403).json(sendError('Only crew members can create tasks', 403));
    const task = await Task.create({ title, description, project: projectId, assignee, priority: priority || 'medium', dueDate, createdBy: userId });
    // Push task ref into project
    await Project.findByIdAndUpdate(projectId, { $push: { tasks: task._id } });
    // Notify assignee if different from creator
    if (assignee && assignee !== userId) {
      await NotificationService.createNotification(assignee, 'task_assigned', userId, `assigned you a task: "${title}"`, projectId);
    }
    res.status(201).json(sendSuccess(task, 'Task created', 201));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

// GET /projects/:projectId/tasks
export const getTasksController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;
  try {
    const tasks = await Task.find({ project: projectId })
      .populate('assignee', 'firstName lastName avatar')
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 });
    res.json(sendSuccess(tasks, 'Tasks fetched'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

// PATCH /tasks/:taskId
export const updateTaskController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { taskId } = req.params;
  const { status, title, description, assignee, priority, dueDate } = req.body;
  try {
    const task = await Task.findByIdAndUpdate(taskId, { status, title, description, assignee, priority, dueDate }, { new: true, runValidators: true })
      .populate('assignee', 'firstName lastName avatar');
    if (!task) return res.status(404).json(sendError('Task not found', 404));
    res.json(sendSuccess(task, 'Task updated'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

// DELETE /tasks/:taskId
export const deleteTaskController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { taskId } = req.params;
  try {
    const task = await Task.findByIdAndDelete(taskId);
    if (!task) return res.status(404).json(sendError('Task not found', 404));
    await Project.findByIdAndUpdate(task.project, { $pull: { tasks: task._id } });
    res.json(sendSuccess(null, 'Task deleted'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});
