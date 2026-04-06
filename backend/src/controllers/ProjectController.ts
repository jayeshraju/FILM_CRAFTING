import { Response } from 'express';
import { AuthRequest, asyncHandler } from '../middleware/error.js';
import { ProjectService } from '../services/ProjectService.js';
import { sendError, sendSuccess } from '../utils/response.js';
import { NotificationService } from '../services/NotificationService.js';
import { Project } from '../models/Project.js';

// GET /projects — all public projects
export const getAllProjectsController = asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const projects = await Project.find({ isPublic: true })
      .populate('creator', 'firstName lastName avatar roles')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(sendSuccess(projects, 'Projects fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const createProjectController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { title, description, genre, status, rolesNeeded } = req.body;

  try {
    // Accept rolesNeeded as either string[] or object[]
    let normalizedRoles: { role: string; count: number; description: string }[] = [];
    if (Array.isArray(rolesNeeded)) {
      normalizedRoles = rolesNeeded.map((r: any) => {
        if (typeof r === 'string') return { role: r, count: 1, description: '' };
        return { role: r.role || '', count: r.count || 1, description: r.description || '' };
      });
    }

    // genre can be string or string[]
    const normalizedGenre = Array.isArray(genre) ? genre : (genre ? [genre] : []);

    // Map simple status values
    const statusMap: Record<string, string> = {
      planning: 'planning',
      active: 'production',
      preproduction: 'preproduction',
      production: 'production',
      postproduction: 'postproduction',
      completed: 'completed',
    };

    const project = await ProjectService.createProject(req.user!.id, {
      title,
      description: description || '',
      genre: normalizedGenre,
      status: statusMap[status] || 'planning',
      rolesNeeded: normalizedRoles,
    });
    res.status(201).json(sendSuccess(project, 'Project created successfully', 201));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const getProjectController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;

  try {
    const project = await ProjectService.getProjectById(projectId);
    if (!project) {
      return res.status(404).json(sendError('Project not found', 404));
    }
    res.json(sendSuccess(project, 'Project fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const getUserProjectsController = asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const projects = await ProjectService.getUserProjects(req.user!.id);
    res.json(sendSuccess(projects, 'Projects fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const addTeamMemberController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;
  const { userId, role } = req.body;

  try {
    // Guard: userId must be provided for this owner-inviting flow
    if (!userId) {
      return res.status(400).json(sendError('userId is required to invite a team member', 400));
    }
    const project = await ProjectService.addTeamMember(projectId, userId, role);
    // Notify the invited user (safe — userId is valid here)
    await NotificationService.createNotification(
      userId,
      'project_invite',
      req.user!.id,
      `invited you to join "${project?.title}"`,
      projectId
    );
    res.json(sendSuccess(project, 'Team member added successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

/**
 * POST /projects/:projectId/collaborate
 * The current user requests to join a project.
 * - Adds them to team[] as { userId: me, role, status: 'pending' }
 * - Sends a notification to the project CREATOR
 */
export const requestCollaborationController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;
  const { role, message } = req.body;

  if (!role) {
    return res.status(400).json(sendError('Your role is required', 400));
  }
  if (!message || !message.trim()) {
    return res.status(400).json(sendError('Please include a message about yourself', 400));
  }

  try {
    // Find project to get the creator ID
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json(sendError('Project not found', 404));
    }

    // Requester's own ID
    const requesterId = req.user!.id;
    const creatorId = project.creator.toString();

    // Prevent requesting to join your own project
    if (requesterId === creatorId) {
      return res.status(400).json(sendError('You cannot request to join your own project', 400));
    }

    // Check if already in team
    const alreadyRequested = project.team.some(
      (m: any) => m.userId?.toString() === requesterId
    );
    if (alreadyRequested) {
      return res.status(400).json(sendError('You have already requested to join this project', 400));
    }

    // Add requester to team as pending
    project.team.push({
      userId: requesterId as any,
      role,
      joinedAt: new Date(),
      status: 'pending',
    } as any);
    await project.save();

    // Notify the PROJECT CREATOR (not the requester)
    if (creatorId) {
      await NotificationService.createNotification(
        creatorId,
        'collaboration_request',
        requesterId,
        `wants to join "${project.title}" as ${role}`,
        projectId
      );
    }

    res.status(201).json(sendSuccess(
      { projectId, role, message, status: 'pending' },
      'Collaboration request sent successfully',
      201
    ));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});


export const approveMemberController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;
  const { userId } = req.body;

  try {
    const project = await ProjectService.approveMember(projectId, userId);
    res.json(sendSuccess(project, 'Member approved successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const searchProjectsController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { query, genre, status } = req.query;

  try {
    const projects = await ProjectService.searchProjects(
      query as string,
      {
        genre,
        status,
      }
    );
    res.json(sendSuccess(projects, 'Projects fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});
