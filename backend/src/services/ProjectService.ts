import { Project } from '../models/Project.js';
import { User } from '../models/User.js';

export class ProjectService {
  static async createProject(creatorId: string, projectData: Record<string, any>) {
    const project = new Project({
      ...projectData,
      creator: creatorId,
    });

    await project.save();
    await project.populate('creator');
    return project;
  }

  static async getProjectById(projectId: string) {
    return await Project.findById(projectId)
      .populate('creator')
      .populate('team.userId')
      .populate('tasks');
  }

  static async getUserProjects(userId: string) {
    return await Project.find({
      $or: [
        { creator: userId },
        { 'team.userId': userId },
      ],
    }).populate('creator');
  }

  static async addTeamMember(projectId: string, userId: string, role: string) {
    const project = await Project.findByIdAndUpdate(
      projectId,
      {
        $push: {
          team: {
            userId,
            role,
            status: 'pending',
          },
        },
      },
      { new: true }
    );
    return project;
  }

  static async approveMember(projectId: string, userId: string) {
    return await Project.findByIdAndUpdate(
      projectId,
      {
        $set: { 'team.$[elem].status': 'accepted' },
      },
      {
        arrayFilters: [{ 'elem.userId': userId }],
        new: true,
      }
    );
  }

  static async rejectMember(projectId: string, userId: string) {
    return await Project.findByIdAndUpdate(
      projectId,
      {
        $set: { 'team.$[elem].status': 'rejected' },
      },
      {
        arrayFilters: [{ 'elem.userId': userId }],
        new: true,
      }
    );
  }

  static async getPendingRequests(projectId: string) {
    return Project.findById(projectId)
      .populate('team.userId', 'firstName lastName avatar roles');
  }

  static async searchProjects(query: string, filters: Record<string, any>) {
    const mongoQuery: Record<string, any> = {
      $or: [
        { title: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
      ],
    };

    if (filters.genre) {
      mongoQuery.genre = filters.genre;
    }
    if (filters.status) {
      mongoQuery.status = filters.status;
    }

    return await Project.find(mongoQuery).populate('creator');
  }
}
