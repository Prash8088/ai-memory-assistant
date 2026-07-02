import React from 'react';
export default function Card({children,title,subtitle,className=''}){return <div className={`card ${className}`}>{(title||subtitle)&&<div className="mb-4">{title&&<h3 className="text-2xl font-semibold text-gray-900">{title}</h3>}{subtitle&&<p className="text-lg text-gray-600 mt-1">{subtitle}</p>}</div>}{children}</div>}
