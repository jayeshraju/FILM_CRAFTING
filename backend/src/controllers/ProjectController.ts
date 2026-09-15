import { Response } from 'express';
import { AuthRequest, asyncHandler } from '../middleware/error.js';
import { ProjectService } from '../services/ProjectService.js';
import { sendError, sendSuccess } from '../utils/response.js';
import { NotificationService } from '../services/NotificationService.js';
import { Project } from '../models/Project.js';
import { Chat } from '../models/Chat.js';
import { User } from '../models/User.js';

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
    // Guard: only project creator can approve
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json(sendError('Project not found', 404));
    if (project.creator.toString() !== req.user!.id) {
      return res.status(403).json(sendError('Only the project creator can approve members', 403));
    }

    const updated = await ProjectService.approveMember(projectId, userId);

    // Notify the approved user
    await NotificationService.createNotification(
      userId,
      'project_invite',
      req.user!.id,
      `accepted your request to join "${project.title}"`,
      projectId
    );

    res.json(sendSuccess(updated, 'Member approved successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const denyMemberController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;
  const { userId } = req.body;

  try {
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json(sendError('Project not found', 404));
    if (project.creator.toString() !== req.user!.id) {
      return res.status(403).json(sendError('Only the project creator can deny members', 403));
    }

    await ProjectService.rejectMember(projectId, userId);

    // Notify the denied user
    await NotificationService.createNotification(
      userId,
      'collaboration_denied',
      req.user!.id,
      `declined your request to join "${project.title}"`,
      projectId
    );

    res.json(sendSuccess(null, 'Member denied successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const getPendingRequestsController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;

  try {
    const project = await Project.findById(projectId)
      .populate('team.userId', 'firstName lastName avatar roles');
    if (!project) return res.status(404).json(sendError('Project not found', 404));
    if (project.creator.toString() !== req.user!.id) {
      return res.status(403).json(sendError('Only the project creator can view pending requests', 403));
    }

    const pending = (project.team as any[]).filter((m: any) => m.status === 'pending');
    res.json(sendSuccess({ team: pending }, 'Pending requests fetched'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const getProjectWorkspaceController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;

  try {
    const project = await Project.findById(projectId)
      .populate('creator', 'firstName lastName avatar')
      .populate('team.userId', 'firstName lastName avatar roles')
      .populate('tasks');
    if (!project) return res.status(404).json(sendError('Project not found', 404));

    const userId = req.user!.id;
    const isCreator = project.creator._id?.toString() === userId || (project.creator as any).toString() === userId;
    const isAcceptedMember = (project.team as any[]).some(
      (m: any) => (m.userId?._id?.toString() === userId || m.userId?.toString() === userId) && m.status === 'accepted'
    );

    if (!isCreator && !isAcceptedMember) {
      return res.status(403).json(sendError('Access denied. You are not an accepted member of this project.', 403));
    }

    // Filter team to only accepted members in the response
    const projectData = project.toObject();
    projectData.team = projectData.team.filter((m: any) => m.status === 'accepted');

    res.json(sendSuccess(projectData, 'Workspace data fetched'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

/**
 * PATCH /api/projects/:projectId/team/:userId/respond
 * Body: { action: 'accept' | 'reject' }
 * Only the project creator can call this.
 *
 * On accept:
 *   1. Set team[userId].status = 'accepted'
 *   2. Create or update the project group chat
 *   3. Notify the applicant
 *
 * On reject:
 *   1. Set team[userId].status = 'rejected'
 *   2. Notify the applicant
 */
export const respondToCollabRequestController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { projectId, userId } = req.params;
  const { action } = req.body;

  if (!['accept', 'reject'].includes(action)) {
    return res.status(400).json(sendError("action must be 'accept' or 'reject'", 400));
  }

  try {
    const project = await Project.findById(projectId).populate('team.userId', 'firstName lastName');
    if (!project) return res.status(404).json(sendError('Project not found', 404));

    // Only creator can respond
    if (project.creator.toString() !== req.user!.id) {
      return res.status(403).json(sendError('Only the project creator can respond to requests', 403));
    }

    // Find the pending team entry
    const member = (project.team as any[]).find(
      (m: any) => m.userId?._id?.toString() === userId || m.userId?.toString() === userId
    );
    if (!member) {
      return res.status(404).json(sendError('Collaboration request not found', 404));
    }
    if (member.status !== 'pending') {
      return res.status(400).json(sendError(`Request already ${member.status}`, 400));
    }

    if (action === 'accept') {
      // ── 1. Mark as accepted ────────────────────────────────────────────
      member.status = 'accepted';

      // ── 2. Create or update project group chat ─────────────────────────
      let chat: any;
      if (project.projectChatId) {
        // Chat already exists — add new member if not already there
        chat = await Chat.findByIdAndUpdate(
          project.projectChatId,
          { $addToSet: { participants: userId } },
          { new: true }
        ).populate('participants', 'firstName lastName');
      } else {
        // First acceptance — create the group chat with creator + all accepted members
        const acceptedIds = (project.team as any[])
          .filter((m: any) => m.status === 'accepted' || m.userId?.toString() === userId || m.userId?._id?.toString() === userId)
          .map((m: any) => m.userId?._id?.toString() || m.userId?.toString());

        const participantIds = [...new Set([project.creator.toString(), ...acceptedIds, userId])];

        chat = new Chat({
          type: 'group',
          name: `${project.title} — Team`,
          participants: participantIds,
        });
        await chat.save();
        await chat.populate('participants', 'firstName lastName');

        // Save chatId on project
        project.projectChatId = chat._id;
      }

      await project.save();

      // ── 3. Notify applicant ─────────────────────────────────────────────
      await NotificationService.createNotification(
        userId,
        'project_invite',
        req.user!.id,
        `accepted your request to join "${project.title}" — you now have access to the project chat`,
        projectId
      );

      return res.json(sendSuccess(
        { status: 'accepted', projectChatId: project.projectChatId, chat },
        'Collaboration request accepted'
      ));

    } else {
      // ── Reject ──────────────────────────────────────────────────────────
      member.status = 'rejected';
      await project.save();

      await NotificationService.createNotification(
        userId,
        'project_invite',
        req.user!.id,
        `reviewed your request to join "${project.title}" — unfortunately it was not accepted at this time`,
        projectId
      );

      return res.json(sendSuccess({ status: 'rejected' }, 'Collaboration request declined'));
    }

  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

/**
 * GET /api/projects/:projectId/chat
 * Returns the project group chat.
 * Only accepted team members and the creator can access it.
 */
export const getProjectChatController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;

  try {
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json(sendError('Project not found', 404));

    const userId = req.user!.id;
    const isCreator = project.creator.toString() === userId;
    const isAcceptedMember = (project.team as any[]).some(
      (m: any) => m.userId?.toString() === userId && m.status === 'accepted'
    );

    if (!isCreator && !isAcceptedMember) {
      return res.status(403).json(sendError('Access denied — you are not a member of this project', 403));
    }

    if (!project.projectChatId) {
      return res.status(404).json(sendError('No project chat exists yet', 404));
    }

    const chat = await Chat.findById(project.projectChatId)
      .populate('participants', 'firstName lastName avatar');

    if (!chat) return res.status(404).json(sendError('Chat not found', 404));

    res.json(sendSuccess(chat, 'Project chat fetched'));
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
