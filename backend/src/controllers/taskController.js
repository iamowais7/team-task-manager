const { validationResult } = require('express-validator');
const prisma = require('../lib/prisma');

const taskInclude = {
  assignee: { select: { id: true, name: true, email: true } },
  creator: { select: { id: true, name: true } },
};

async function getMembership(userId, projectId) {
  return prisma.projectMember.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });
}

const getMy = async (req, res) => {
  try {
    const tasks = await prisma.task.findMany({
      where: { assigneeId: req.user.id },
      include: {
        ...taskInclude,
        project: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const getByProject = async (req, res) => {
  try {
    const membership = await getMembership(req.user.id, req.params.projectId);
    if (!membership) return res.status(403).json({ error: 'Access denied' });

    const { status, priority, assigneeId } = req.query;
    const where = { projectId: req.params.projectId };
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assigneeId) where.assigneeId = assigneeId;

    const tasks = await prisma.task.findMany({
      where,
      include: taskInclude,
      orderBy: { createdAt: 'desc' },
    });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const create = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const membership = await getMembership(req.user.id, req.params.projectId);
    if (!membership || membership.role !== 'ADMIN') return res.status(403).json({ error: 'Admin only' });

    const { title, description, dueDate, priority, status, assigneeId } = req.body;

    if (assigneeId) {
      const assigneeMembership = await getMembership(assigneeId, req.params.projectId);
      if (!assigneeMembership) return res.status(400).json({ error: 'Assignee must be a project member' });
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        dueDate: dueDate ? new Date(dueDate) : null,
        priority: priority || 'MEDIUM',
        status: status || 'TODO',
        projectId: req.params.projectId,
        assigneeId: assigneeId || null,
        creatorId: req.user.id,
      },
      include: taskInclude,
    });
    res.status(201).json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const update = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const membership = await getMembership(req.user.id, task.projectId);
    if (!membership) return res.status(403).json({ error: 'Access denied' });

    const isAdmin = membership.role === 'ADMIN';
    const isAssignee = task.assigneeId === req.user.id;

    if (!isAdmin && !isAssignee) return res.status(403).json({ error: 'Not authorized to update this task' });

    const { title, description, dueDate, priority, status, assigneeId } = req.body;

    const data = isAdmin
      ? {
          ...(title !== undefined && { title }),
          ...(description !== undefined && { description }),
          ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
          ...(priority !== undefined && { priority }),
          ...(status !== undefined && { status }),
          ...(assigneeId !== undefined && { assigneeId: assigneeId || null }),
        }
      : {
          ...(status !== undefined && { status }),
        };

    const updated = await prisma.task.update({
      where: { id: req.params.id },
      data,
      include: taskInclude,
    });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const remove = async (req, res) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const membership = await getMembership(req.user.id, task.projectId);
    if (!membership || membership.role !== 'ADMIN') return res.status(403).json({ error: 'Admin only' });

    await prisma.task.delete({ where: { id: req.params.id } });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getMy, getByProject, create, update, remove };
