import { Activity, Cross, Heart, Network, Pill, Sparkles, Stethoscope } from 'lucide-react';
const motifs = [Cross,Activity,Stethoscope,Heart,Network,Pill,Sparkles,Cross,Heart,Stethoscope,Network,Pill,Activity,Sparkles];
const positions = [[4,8],[14,7],[9,17],[4,27],[9,83],[4,92],[14,93],[4,71],[95,77],[91,83],[91,16],[95,30],[95,92],[86,8]];
const colors = ['#8EC4B6','#B7A6CE','#92AFCA','#E5A5B4','#B999C2','#9DB3D5'];
export function Motifs(){return <div aria-hidden="true" className="public-motifs">{motifs.map((Icon,i)=><Icon key={i} strokeWidth={1.5} style={{left:positions[i][0]+'%',top:positions[i][1]+'%',color:colors[i%colors.length]}}/>)}{[10,3,90,96,7,92].map((x,i)=><i key={x} style={{left:x+'%',top:[5,19,5,21,34,69][i]+'%',background:colors[i]}}/>)}</div>;}
