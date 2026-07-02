import React from 'react';
import { XIcon } from 'lucide-react';
export default function Modal({isOpen,onClose,title,children}){if(!isOpen)return null;return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"><div className="w-full max-w-2xl rounded-xl bg-white"><div className="flex items-center justify-between border-b p-5"><h3 className="text-2xl font-semibold">{title}</h3><button onClick={onClose}><XIcon /></button></div><div className="p-5">{children}</div></div></div>}
