import {ShipmentDetail} from "@/components/shipment-detail/detail";
export default async function Page({params}:{params:Promise<{id:string}>}){return <ShipmentDetail id={(await params).id}/>}