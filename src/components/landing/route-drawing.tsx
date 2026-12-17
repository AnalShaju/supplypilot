import {Truck} from "lucide-react";
export function RouteDrawing(){
 return <svg className="route-drawing" viewBox="0 0 620 230" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Sample route from Scranton to Utica">
 <defs><pattern id="blocks" width="44" height="30" patternTransform="rotate(-26)" patternUnits="userSpaceOnUse"><rect width="44" height="30" fill="#f2f2ef"/><rect x="2" y="2" width="39" height="24" rx="3" fill="#e7e7e3" stroke="#fff" strokeWidth="2"/></pattern></defs>
 <rect width="620" height="230" fill="url(#blocks)"/>
 <path d="M-15 10 Q80 85 119 68T212 95Q260 145 331 114T452 96Q510 85 559 140T650 163" stroke="#d4dddc" fill="none" strokeWidth="17"/>
 <g fill="none" stroke="#fff" strokeWidth="7"><path d="M-20 149Q115 110 182 129T328 70T650 48"/><path d="M60 -20Q175 76 251 70T395 256"/><path d="M-10 58L147 176 222 192 360 150 457 32 588 -20"/><path d="M410 253Q465 155 575 162L640 137"/></g>
 <path d="M102 168L178 132Q184 129 198 129L254 129Q263 129 269 123L316 82Q323 76 335 76L411 76Q421 76 431 69L486 34" stroke="white" strokeWidth="9" strokeLinejoin="round" fill="none"/>
 <path d="M102 168L178 132Q184 129 198 129L254 129Q263 129 269 123L316 82Q323 76 335 76L411 76Q421 76 431 69L486 34" stroke="#292929" strokeWidth="3" strokeDasharray="5 3" fill="none"/>
 <g fill="#171717" stroke="white" strokeWidth="3"><circle cx="102" cy="168" r="7"/><circle cx="486" cy="34" r="7"/></g>
 <g fontFamily="sans-serif" fontSize="13" fontWeight="600" fill="#242424"><rect x="65" y="180" width="76" height="24" rx="5" fill="white"/><text x="74" y="196">Scranton</text><rect x="499" y="21" width="52" height="24" rx="5" fill="white"/><text x="508" y="38">Utica</text></g>
 <circle cx="290" cy="104" r="19" fill="#2563eb" stroke="white" strokeWidth="4"/><Truck x="280" y="94" width="20" height="20" color="white"/></svg>
}