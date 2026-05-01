import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { CheckSquare, AlertTriangle, ListTodo, Users } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, PriorityBadge } from '../components/Badge';

const STATUS_COLORS = { TODO: '#6b7280', IN_PROGRESS: '#3b82f6', DONE: '#22c55e' };
const STATUS_LABELS = { TODO: 'To Do', IN_PROGRESS: 'In Progress', DONE: 'Done' };

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className={`p-3 rounded-xl ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    api.get('/dashboard')
      .then((res) => setStats(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
      </div>
    );
  }

  const pieData = (stats?.tasksByStatus || []).map((t) => ({
    name: STATUS_LABELS[t.status] || t.status,
    value: t.count,
    color: STATUS_COLORS[t.status] || '#6b7280',
  }));

  const doneCount = stats?.tasksByStatus?.find((t) => t.status === 'DONE')?._count || stats?.tasksByStatus?.find((t) => t.status === 'DONE')?.count || 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Good morning, {user?.name?.split(' ')[0]}!</h1>
        <p className="text-gray-500 mt-1">Here's what's happening across your projects.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={ListTodo} label="Total Tasks" value={stats?.totalTasks ?? 0} color="bg-indigo-500" />
        <StatCard icon={CheckSquare} label="Completed" value={doneCount} color="bg-green-500" sub="tasks done" />
        <StatCard icon={AlertTriangle} label="Overdue" value={stats?.overdueTasks ?? 0} color="bg-red-500" sub="need attention" />
        <StatCard icon={Users} label="My Open Tasks" value={stats?.myOpenTasks ?? 0} color="bg-blue-500" sub="assigned to me" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tasks by status - Pie Chart */}
        <div className="card p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Tasks by Status</h2>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                  {pieData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v, name) => [v, name]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-gray-400 text-sm">No tasks yet</div>
          )}
        </div>

        {/* Tasks per user - Bar Chart */}
        <div className="card p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Tasks per Team Member</h2>
          {stats?.tasksByUser?.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.tasksByUser} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} name="Tasks" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-gray-400 text-sm">No assigned tasks yet</div>
          )}
        </div>
      </div>

      {/* Recent tasks */}
      <div className="card">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-900">Recent Tasks</h2>
        </div>
        {stats?.recentTasks?.length > 0 ? (
          <div className="divide-y divide-gray-100">
            {stats.recentTasks.map((task) => (
              <div key={task.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{task.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {task.project?.name} · {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <PriorityBadge priority={task.priority} />
                  <StatusBadge status={task.status} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-gray-400 text-sm">
            No tasks yet.{' '}
            <Link to="/projects" className="text-indigo-600 hover:underline">
              Create a project
            </Link>{' '}
            to get started.
          </div>
        )}
      </div>
    </div>
  );
}
