import type {CSSProperties} from 'react';
const names:Record<string,string>={profile:'user',basket:'cart',bag:'paket-vpp',delivery:'kurerskie-pakety',book:'articles',check:'down',close:'close',trash:'trash',phone:'user',arrow:'chevron'};
export function Icon({name,size=24}:{name:string;size?:number}){const file=names[name]??name;return <span aria-hidden="true" className="icon" style={{'--icon':`url("/images/icons/${file}.svg")`,width:size/16+'rem',height:size/16+'rem'} as CSSProperties}/>}
