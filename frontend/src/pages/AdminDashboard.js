import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AdminAPI } from '../services/api.service';
import Card from '../components/Common/Card';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { const load = async () => { try { const [statsRes, usersRes] = await Promise.allSettled([AdminAPI.getStats(), AdminAPI.getUsers()]); if (statsRes.status === 'fulfilled') setStats(statsRes.value.data); if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data.users || usersRes.value.data || []); } catch { toast.error('Could not load admin data'); } finally { setLoading(false); } }; load(); }, []);
  if (loading) return <Card><p>Loading admin dashboard...</p></Card>;
  return <div className="space-y-6"><div><h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1><p className="text-lg text-gray-600">View users and system status.</p></div><div className="grid gap-4 md:grid-cols-3"><Card title={(stats?.totalUsers || users.length || 0).toString()} subtitle="Users"/><Card title={(stats?.activeUsers || 0).toString()} subtitle="Active users"/><Card title={(stats?.totalReports || 0).toString()} subtitle="Reports"/></div><Card title="Users"><div className="overflow-x-auto"><table className="w-full text-left"><thead><tr className="border-b"><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th></tr></thead><tbody>{users.map((user) => <tr key={user._id || user.id} className="border-b"><td className="p-3">{user.fullName}</td><td className="p-3">{user.email}</td><td className="p-3 capitalize">{user.role}</td></tr>)}</tbody></table>{users.length === 0 && <p className="py-6 text-center text-gray-500">No users loaded.</p>}</div></Card></div>;
};
export default AdminDashboard;
