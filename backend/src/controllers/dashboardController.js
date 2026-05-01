const prisma = require('../lib/prisma');

const getStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const userMemberships = await prisma.projectMember.findMany({
      where: { userId },
      select: { projectId: true },
    });
    const projectIds = userMemberships.map((m) => m.projectId);

    if (projectIds.length === 0) {
      return res.json({
        totalTasks: 0,
        tasksByStatus: [],
        overdueTasks: 0,
        tasksByUser: [],
        recentTasks: [],
        myOpenTasks: 0,
      });
    }

    const now = new Date();

    const [totalTasks, tasksByStatus, overdueTasks, tasksByUser, recentTasks, myOpenTasks] = await Promise.all([
      prisma.task.count({ where: { projectId: { in: projectIds } } }),

      prisma.task.groupBy({
        by: ['status'],
        where: { projectId: { in: projectIds } },
        _count: true,
      }),

      prisma.task.count({
        where: {
          projectId: { in: projectIds },
          dueDate: { lt: now },
          status: { not: 'DONE' },
        },
      }),

      prisma.task.groupBy({
        by: ['assigneeId'],
        where: { projectId: { in: projectIds }, assigneeId: { not: null } },
        _count: true,
      }),

      prisma.task.findMany({
        where: { projectId: { in: projectIds } },
        include: {
          assignee: { select: { name: true } },
          project: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),

      prisma.task.count({
        where: { assigneeId: userId, status: { not: 'DONE' } },
      }),
    ]);

    const userIds = tasksByUser.map((t) => t.assigneeId).filter(Boolean);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true },
    });
    const userMap = Object.fromEntries(users.map((u) => [u.id, u.name]));

    res.json({
      totalTasks,
      tasksByStatus: tasksByStatus.map((t) => ({ status: t.status, count: t._count })),
      overdueTasks,
      tasksByUser: tasksByUser.map((t) => ({
        name: userMap[t.assigneeId] || 'Unknown',
        count: t._count,
      })),
      recentTasks,
      myOpenTasks,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getStats };
