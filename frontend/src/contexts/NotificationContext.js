import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { NotificationAPI } from '../services/api.service';
const NotificationContext = createContext();
export const useNotification = () => useContext(NotificationContext);
export const NotificationProvider = ({ children }) => { const {token,isAuthenticated}=useAuth(); const [notifications,setNotifications]=useState([]); const [unreadCount,setUnreadCount]=useState(0); useEffect(()=>{ if(!token||!isAuthenticated){setNotifications([]);setUnreadCount(0);return;} const load=async()=>{try{const r=await NotificationAPI.getAll({limit:5}); setNotifications(r.data.notifications||[]); setUnreadCount(r.data.unread||0);}catch{}}; load(); const i=setInterval(load,30000); return()=>clearInterval(i);},[token,isAuthenticated]); return <NotificationContext.Provider value={{notifications,unreadCount}}>{children}</NotificationContext.Provider>; };
