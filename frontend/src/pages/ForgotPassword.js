import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthAPI } from '../services/api.service';
import Button from '../components/Common/Button';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async (e) => { e.preventDefault(); try { setLoading(true); await AuthAPI.forgotPassword(email); toast.success('Password reset email sent'); } catch (error) { toast.error(error.response?.data?.message || 'Could not send reset email'); } finally { setLoading(false); } };
  return <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4"><div className="w-full max-w-md rounded-lg bg-white p-8 shadow"><h1 className="text-2xl font-bold text-gray-900">Forgot Password</h1><p className="mt-3 text-gray-600">Enter your email and we will send a reset link.</p><form onSubmit={submit} className="mt-6 space-y-4"><input className="input-large" type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required/><Button type="submit" loading={loading} className="w-full">Send Reset Link</Button></form><Link to="/login" className="mt-4 inline-block text-primary-600">Back to login</Link></div></div>;
};
export default ForgotPassword;
