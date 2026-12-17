"use client";
import dynamic from "next/dynamic";
export const TrackingMap=dynamic(()=>import("./map-canvas"),{ssr:false,loading:()=> <div className="p-5">Loading map…</div>});