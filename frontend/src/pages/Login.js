import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleSubmit = async (e) => { e.preventDefault(); setIsLoading(true); const result = await login(formData.email, formData.password); setIsLoading(false); if (result.success) navigate(result.user?.role === 'caregiver' ? '/caregiver' : '/dashboard'); };
  return <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-blue-50 p-4"><div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-8"><div className="text-center mb-8"><div className="w-20 h-20 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-4"><span className="text-white text-3xl font-bold">AI</span></div><h1 className="text-3xl font-bold text-gray-900">AI Memory Assistant</h1><p className="text-lg text-gray-600 mt-2">Welcome back!</p><p className="text-base text-gray-500 mt-1">Elderly users and caregivers can log in here.</p></div><form onSubmit={handleSubmit} className="space-y-6"><div><label className="block text-lg font-medium text-gray-700 mb-2">Email Address</label><input type="email" name="email" value={formData.email} onChange={handleChange} required className="input-large" placeholder="Enter your email" /></div><div><label className="block text-lg font-medium text-gray-700 mb-2">Password</label><div className="relative"><input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} required className="input-large pr-12" placeholder="Enter your password" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700">{showPassword ? <EyeOffIcon className="w-6 h-6" /> : <EyeIcon className="w-6 h-6" />}</button></div></div><div className="flex items-center justify-between"><Link to="/forgot-password" className="text-lg text-primary-600 hover:text-primary-700">Forgot Password?</Link></div><button type="submit" disabled={isLoading} className="w-full btn-large btn-primary">{isLoading ? 'Logging in...' : 'Login'}</button></form><p className="text-center text-lg text-gray-600 mt-6">Don't have an account? <Link to="/register" className="text-primary-600 hover:text-primary-700 font-semibold">Register here</Link></p></div></div>;
};
export default Login;
