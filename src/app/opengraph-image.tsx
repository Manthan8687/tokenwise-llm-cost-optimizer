import {ImageResponse} from "next/og";
export const runtime="edge";
export const alt="TokenWise — LLM cost optimizer";
export const size={width:1200,height:630};
export default function Image(){return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"center",padding:80,background:"#f5f6f3",color:"#17231f"}}><div style={{fontSize:28,color:"#0c6652"}}>TOKENWISE / LLM COST AUDIT</div><div style={{fontSize:84,fontWeight:800,marginTop:35}}>Your AI bill is</div><div style={{fontSize:100,fontWeight:800,color:"#0c6652"}}>optimizable.</div><div style={{fontSize:28,marginTop:35,color:"#68756f"}}>Find the lowest-cost model stack that gets the job done.</div></div>,size)}
