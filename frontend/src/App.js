import React,{useEffect}from'react';
import { Navigate,Route,Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './contexts/AuthContext';
import Layout from './components/Layout/Layout';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import ReminderWatcher from './components/Common/ReminderWatcher';
import Login from './pages/Login';import Register from './pages/Register';import Dashboard from './pages/Dashboard';import Medicines from './pages/Medicines';import Appointments from './pages/Appointments';import Tasks from './pages/Tasks';import EmergencyContacts from './pages/EmergencyContacts';import VoiceAssistant from './pages/VoiceAssistant';import Profile from './pages/Profile';import Reports from './pages/Reports';import CaregiverDashboard from './pages/CaregiverDashboard';
const Simple=({title})=><div className="card"><h1 className="text-3xl font-bold">{title}</h1></div>;
export default function App(){const{initialize,loading}=useAuth();useEffect(()=>{initialize()},[initialize]);if(loading)return <div className="flex min-h-screen items-center justify-center text-2xl text-primary-600">Loading...</div>;return <><Toaster position="top-right"/><ReminderWatcher/><Routes><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/><Route path="/forgot-password" element={<Simple title="Forgot Password"/>}/><Route path="/reset-password/:token" element={<Simple title="Reset Password"/>}/><Route element={<ProtectedRoute/>}><Route element={<Layout/>}><Route path="/" element={<Navigate to="/dashboard"/>}/><Route path="/dashboard" element={<Dashboard/>}/><Route path="/medicines" element={<Medicines/>}/><Route path="/appointments" element={<Appointments/>}/><Route path="/tasks" element={<Tasks/>}/><Route path="/emergency-contacts" element={<EmergencyContacts/>}/><Route path="/voice-assistant" element={<VoiceAssistant/>}/><Route path="/profile" element={<Profile/>}/><Route path="/reports" element={<Reports/>}/><Route path="/caregiver" element={<CaregiverDashboard/>}/></Route></Route><Route path="*" element={<Navigate to="/dashboard"/>}/></Routes></>}

