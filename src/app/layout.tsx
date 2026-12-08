import type {ReactNode} from 'react';
import type {Viewport} from 'next';
import localFont from 'next/font/local';
import '@/styles/globals.css';
import {Shell} from '@/components/layout/Shell';
import '@/styles/layout.css';
import '@/styles/shop.css';
import '@/styles/category.css';
import '@/styles/states.css';
import '@/styles/motion.css';
const onest=localFont({src:[{path:'./fonts/Medium.woff2',weight:'500'},{path:'./fonts/SemiBold.woff2',weight:'600'},{path:'./fonts/Bold.woff2',weight:'700'}],variable:'--onest',display:'swap'});
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#ecf0f2'};
export default function Layout({children}:{children:ReactNode}){return <html lang="ru" className={onest.variable}><body><Shell>{children}</Shell></body></html>}
