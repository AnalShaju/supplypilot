"use client";
import {useAllShipments} from "@/hooks/shipments";
import {DataState} from "@/components/shared/data-state";
import {ShipmentList} from "./shipment-list";
export function LiveList(){const result=useAllShipments();return result.data?<ShipmentList items={result.data}/>:<DataState {...result}/>}