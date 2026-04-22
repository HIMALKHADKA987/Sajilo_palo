import bankIcon from "../assets/icons/bank.svg";import hospitalIcon from "../assets/icons/hospital.svg";import govtIcon from "../assets/icons/govt.svg";import allIcon from "../assets/icons/all.svg";

const chips=[{label:"All",icon:allIcon},{label:"Bank",icon:bankIcon},{label:"Hospital",icon:hospitalIcon},{label:"Govt Office",icon:govtIcon}];

export default function FilterChips({ selected, onChange }){return(<div className="chips" role="tablist" aria-label="Filter by service type">{chips.map(c=>{const isActive=selected===c.label;return(<button key={c.label} className={`chip ${isActive?"active":""}`} role="tab" aria-selected={isActive} onClick={()=>onChange(c.label)}><img src={c.icon} alt="" className="chip-icon"/><span className="chip-label">{c.label}</span></button>);})}</div>);}