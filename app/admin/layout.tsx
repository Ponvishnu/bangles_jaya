import type { Metadata } from 'next';
export const metadata:Metadata={robots:{index:false,follow:false},title:{default:'Studio Portal',template:'%s | Studio'}};
export default function AdminLayout({children}:{children:React.ReactNode}){return children}
