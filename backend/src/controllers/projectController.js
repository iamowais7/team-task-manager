const { validationResult } = require('express-validator');
const prisma = require('../lib/prisma');

const memberSelect = { user: { select: { id: true, name: true, email: true } } };

async function getUserMembership(userId, projectId) {
  return prisma.projectMember.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });
}

const getAll = async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      where: { members: { some: { userId: req.user.id } } },
      include: {
        members: { include: memberSelect },
        _count: { select: { tasks: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const result = projects.map((p) => {
      const membership = p.members.find((m) => m.userId === req.user.id);
      return { ...p, currentUserRole: membership?.role };
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const create = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { name, description } = req.body;
  try {
    const project = await prisma.project.create({
      data: {
        name,
        description,
        members: { create: { userId: req.user.id, role: 'ADMIN' } },
      },
      include: {
        members: { include: memberSelect },
        _count: { select: { tasks: true } },
      },
    });
    res.status(201).json({ ...project, currentUserRole: 'ADMIN' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const getOne = async (req, res) => {
  try {
    const membership = await getUserMembership(req.user.id, req.params.id);
    if (!membership) return res.status(403).json({ error: 'Access denied' });

    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        members: { include: memberSelect },
        tasks: {
          include: {
            assignee: { select: { id: true, name: true, email: true } },
            creator: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!project) return res.status(404).json({ error: 'Project not found' });

    res.json({ ...project, currentUserRole: membership.role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const update = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const membership = await getUserMembership(req.user.id, req.params.id);
    if (!membership || membership.role !== 'ADMIN') return res.status(403).json({ error: 'Admin only' });

    const { name, description } = req.body;
    const project = await prisma.project.update({
      where: { id: req.params.id },
      data: { ...(name && { name }), ...(description !== undefined && { description }) },
    });
    res.json(project);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const remove = async (req, res) => {
  try {
    const membership = await getUserMembership(req.user.id, req.params.id);
    if (!membership || membership.role !== 'ADMIN') return res.status(403).json({ error: 'Admin only' });

    await prisma.project.delete({ where: { id: req.params.id } });
    res.json({ message: 'Project deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const getMembers = async (req, res) => {
  try {
    const membership = await getUserMembership(req.user.id, req.params.id);
    if (!membership) return res.status(403).json({ error: 'Access denied' });

    const members = await prisma.projectMember.findMany({
      where: { projectId: req.params.id },
      include: memberSelect,
    });
    res.json(members);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const addMember = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const membership = await getUserMembership(req.user.id, req.params.id);
    if (!membership || membership.role !== 'ADMIN') return res.status(403).json({ error: 'Admin only' });

    const { email, role = 'MEMBER' } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(404).json({ error: 'User not found. Ask them to sign up first.' });

    const existing = await getUserMembership(user.id, req.params.id);
    if (existing) return res.status(409).json({ error: 'User is already a member' });

    const member = await prisma.projectMember.create({
      data: { userId: user.id, projectId: req.params.id, role },
      include: memberSelect,
    });
    res.status(201).json(member);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const removeMember = async (req, res) => {
  try {
    const membership = await getUserMembership(req.user.id, req.params.id);
    if (!membership || membership.role !== 'ADMIN') return res.status(403).json({ error: 'Admin only' });

    if (req.params.userId === req.user.id) return res.status(400).json({ error: 'Cannot remove yourself as admin' });

    await prisma.projectMember.delete({
      where: { userId_projectId: { userId: req.params.userId, projectId: req.params.id } },
    });
    res.json({ message: 'Member removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getAll, create, getOne, update, remove, getMembers, addMember, removeMember };
