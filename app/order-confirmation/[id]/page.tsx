import { OrderConfirmation } from './confirmation';export const metadata={title:'Order Confirmation',robots:{index:false,follow:false}};
export default async function Confirm({params}:{params:Promise<{id:string}>}){const {id}=await params;return <div className="wrap"><OrderConfirmation id={id}/></div>}
