import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PillIcon, CalendarIcon, CheckSquareIcon, PhoneIcon, AlertCircleIcon, MicIcon } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { AppointmentAPI, EmergencyContactAPI, MedicineAPI, NotificationAPI, TaskAPI } from '../services/api.service';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ medicines: 0, pendingMedicines: 0, appointments: 0, tasks: 0, completedTasks: 0, emergencyContacts: 0, adherence: 0 });
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchDashboardData(); }, []);

  const fetchDashboardData = async () => {
    try {
      const [medicinesRes, appointmentsRes, tasksRes, contactsRes, notificationsRes] = await Promise.all([
        MedicineAPI.getAll(),
        AppointmentAPI.getAll({ status: 'upcoming' }),
        TaskAPI.getAll(),
        EmergencyContactAPI.getAll(),
        NotificationAPI.getAll({ limit: 5 }),
      ]);

      const medicines = medicinesRes.data || [];
      const appointments = appointmentsRes.data || [];
      const tasks = tasksRes.data || [];
      const contacts = contactsRes.data || [];
      const notifications = notificationsRes.data?.notifications || [];
      const pendingMedicines = medicines.filter((m) => !m.taken && m.status === 'active').length;
      const completedTasks = tasks.filter((t) => t.status === 'completed').length;
      const adherence = medicines.length > 0 ? Math.round((medicines.filter((m) => m.taken).length / medicines.length) * 100) : 0;

      setStats({ medicines: medicines.length, pendingMedicines, appointments: appointments.length, tasks: tasks.length, completedTasks, emergencyContacts: contacts.length, adherence });
      setRecentNotifications(notifications);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, link }) => (
    <Link to={link} className="block">
      <div className="card hover:shadow-xl transition-shadow">
        <div className="flex items-center justify-between">
          <div><p className="text-lg text-gray-600">{title}</p><p className="text-4xl font-bold text-gray-900 mt-2">{value}</p></div>
          <div className={`p-4 rounded-full ${color}`}><Icon className="w-8 h-8 text-white" /></div>
        </div>
      </div>
    </Link>
  );

  if (loading) return <div className="flex items-center justify-center min-h-[400px]"><div className="text-2xl text-primary-600">Loading dashboard...</div></div>;

  return <div className="space-y-6">
    <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-xl p-8 text-white"><h1 className="text-3xl font-bold">Welcome back, {user?.fullName}!</h1><p className="text-lg text-primary-100 mt-2">Here is your health summary for today</p></div>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatCard title="Total Medicines" value={stats.medicines} icon={PillIcon} color="bg-blue-600" link="/medicines" />
      <StatCard title="Pending Medicines" value={stats.pendingMedicines} icon={AlertCircleIcon} color="bg-yellow-600" link="/medicines" />
      <StatCard title="Upcoming Appointments" value={stats.appointments} icon={CalendarIcon} color="bg-purple-600" link="/appointments" />
      <StatCard title="Task Completion" value={`${stats.completedTasks}/${stats.tasks}`} icon={CheckSquareIcon} color="bg-green-600" link="/tasks" />
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="card"><h3 className="text-2xl font-semibold mb-4">Medication Adherence</h3><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={[{day:'Mon',taken:80},{day:'Tue',taken:90},{day:'Wed',taken:75},{day:'Thu',taken:95},{day:'Fri',taken:85},{day:'Sat',taken:70},{day:'Sun',taken:88}]}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="day" /><YAxis /><Tooltip /><Bar dataKey="taken" fill="#0ea5e9" /></BarChart></ResponsiveContainer></div><p className="text-center text-lg text-gray-600 mt-4">Current Adherence: <span className="font-bold text-primary-600">{stats.adherence}%</span></p></div>
      <div className="card bg-gradient-to-br from-purple-50 to-blue-50 border-2 border-primary-300"><div className="flex flex-col items-center justify-center h-full space-y-4 p-4"><div className="w-24 h-24 bg-primary-600 rounded-full flex items-center justify-center"><MicIcon className="w-12 h-12 text-white" /></div><h3 className="text-2xl font-bold text-gray-900">AI Voice Assistant</h3><p className="text-lg text-gray-700 text-center">Ask me about your medicines, appointments, or tasks</p><Link to="/voice-assistant" className="btn-large btn-primary w-full text-center">Open Voice Assistant</Link></div></div>
    </div>
    <div className="card"><h3 className="text-2xl font-semibold mb-4">Recent Notifications</h3>{recentNotifications.length > 0 ? <div className="space-y-3">{recentNotifications.map((n) => <div key={n._id} className={`p-4 rounded-lg border ${n.read ? 'bg-gray-50' : 'bg-primary-50 border-primary-200'}`}><p className="font-semibold text-lg">{n.title}</p><p className="text-gray-600">{n.message}</p></div>)}</div> : <p className="text-lg text-gray-500 text-center py-8">No notifications yet</p>}</div>
  </div>;
};
export default Dashboard;
