import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthAPI } from '../services/api.service';
import Button from '../components/Common/Button';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async (e) => { e.preventDefault(); if (newPassword !== confirmPassword) return toast.error('Passwords do not match'); try { setLoading(true); await AuthAPI.resetPassword({ token, newPassword }); toast.success('Password reset successful'); navigate('/login'); } catch (error) { toast.error(error.response?.data?.message || 'Could not reset password'); } finally { setLoading(false); } };
  return <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4"><div className="w-full max-w-md rounded-lg bg-white p-8 shadow"><h1 className="text-2xl font-bold text-gray-900">Reset Password</h1><form onSubmit={submit} className="mt-6 space-y-4"><input className="input-large" type="password" placeholder="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required/><input className="input-large" type="password" placeholder="Confirm password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required/><Button type="submit" loading={loading} className="w-full">Reset Password</Button></form><Link to="/login" className="mt-4 inline-block text-primary-600">Back to login</Link></div></div>;
};
export default ResetPassword;
