import React from 'react';
import { MenuIcon } from 'lucide-react';
export default function Header({setOpen}){return <header className="sticky top-0 z-10 flex items-center justify-between bg-white p-4 shadow"><button className="lg:hidden" onClick={()=>setOpen(true)}><MenuIcon/></button><h2 className="text-xl font-semibold">AI Memory Assistant</h2></header>}
