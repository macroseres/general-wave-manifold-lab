import {intersectionTex} from './scientificNotation.js'

/**
 * Hover card of the 3D points. Every point shows the same two lines: symbol = where it lies, and
 * one short sentence. The rules go by symbol, so two controls that draw a point agree on its card.
 */
const kinds=Object.freeze({
  doubleSonic:'Interseção da dupla sônica com a inflexão',
  doubleSonicBtMinus:'Interseção da dupla sônica com Bogdanov–Takens à esquerda',
  doubleSonicBtPlus:'Interseção da dupla sônica com Bogdanov–Takens à direita',
  hysteresisBtMinus:'Interseção da histerese com Bogdanov–Takens à esquerda',
  hysteresisBtPlus:'Interseção da histerese com Bogdanov–Takens à direita',
  hysteresisSecondaryMinus:'Interseção da histerese com a bifurcação secundária à esquerda',
  hysteresisSecondaryPlus:'Interseção da histerese com a bifurcação secundária à direita',
  inflectionCoincidence:'Interseção da inflexão com a coincidência',
})

const Rs=String.raw`\mathcal R_s(P_s)`,Rf=String.raw`\mathcal R_f(P_f)`,dagger=String.raw`^\dagger`
const forw=U=>String.raw`\mathcal H^{\mathrm{forw}}(${U})`,back=U=>String.raw`\mathcal H^{\mathrm{back}}(${U})`
const J=String.raw`\mathcal J`,E=String.raw`\mathcal E`,DS=String.raw`\mathcal{DS}`
const C=family=>String.raw`\mathcal C_${family}`,S=sign=>String.raw`\mathcal S^{${sign}}`
const meet=(a,b)=>(tex)=>String.raw`${tex}=${a}\cap ${b}`
const on=place=>tex=>String.raw`${tex}\in ${place}`
const other=sign=>sign==='+'?'-':'+'

// [symbol, formula, sentence]. Signs come without \boldsymbol and capture groups reach both builders.
const rules=[
  [/^P_s$/,()=>meet(forw('U_L'),C('s')),()=>'Início da onda lenta'],
  [/^P_f$/,()=>meet(back('U_R'),C('f')),()=>'Início da onda rápida'],
  [/^P_f\^\{\\mathrm\{forw\}\}$/,()=>meet(forw('U_L'),C('f')),()=>'Hugoniot forward na característica rápida'],
  [/^P_s\^\{\\mathrm\{back\}\}$/,()=>meet(back('U_R'),C('s')),()=>'Hugoniot backward na característica lenta'],
  [/^J_\{\d+,s\}$/,()=>meet(Rs,J),()=>'Inflexão da rarefação lenta'],
  [/^J_(?:f|\{\d+,f\})$/,()=>meet(Rf,J),()=>'Inflexão da rarefação rápida'],
  [/^\(J_f\)\^\\dagger$/,()=>meet(`(${Rf})${dagger}`,J),()=>'Inflexão da rarefação rápida refletida'],
  [/^E_\{\d+,s\}$/,()=>meet(Rs,E),()=>'Rarefação lenta na coincidência'],
  [/^E_\{\d+,f\}$/,()=>meet(Rf,E),()=>'Rarefação rápida na coincidência'],
  [/^\\mathrm\{DS\}_(?:s|\{\d+,s\})$/,()=>meet('K_s',DS),()=>'Composta lenta na dupla sônica'],
  [/^\\mathrm\{DS\}_(?:f|\{\d+,f\})$/,()=>meet('K_f',DS),()=>'Composta rápida na dupla sônica'],
  [/^\(\\mathrm\{DS\}_(?:f|\{\d+,f\})\)\^\\dagger$/,()=>meet(`(K_f)${dagger}`,DS),()=>'Composta rápida refletida na dupla sônica'],
  [/^Q(?:_\{\w+\})?\^\{\\mathrm\{forw\},([+-])\}$/,sign=>meet(forw('U_L'),S(sign)),
    sign=>sign==='+'?'Hugoniot forward na sônica à direita':'Hugoniot forward na sônica à esquerda'],
  [/^Q(?:_\{\w+\})?\^\{\\mathrm\{back\},([+-])\}$/,sign=>meet(back('U_R'),S(sign)),
    sign=>sign==='+'?'Hugoniot backward na sônica à direita':'Hugoniot backward na sônica à esquerda'],
  // † exchanges the sonic surfaces: (Q^{back,+})^† lies on S^-.
  [/^\(Q(?:_\{\w+\})?\^\{\\mathrm\{back\},([+-])\}\)\^\\dagger$/,sign=>meet(`(${back('U_R')})${dagger}`,S(other(sign))),
    sign=>sign==='-'?'Hugoniot backward refletida na sônica à direita':'Hugoniot backward refletida na sônica à esquerda'],
  [/^Q\^([+-])$/,sign=>meet(back('U_R'),S(sign)),
    sign=>sign==='+'?'Hugoniot backward na sônica à direita':'Hugoniot backward na sônica à esquerda'],
  [/^\(J_\{f,S\}\)\^\\dagger$/,()=>on(`(S_f)${dagger}`),()=>'Fim do choque local rápido refletido'],
  [/^\(J_\{f,K\}\)\^\\dagger$/,()=>on(`(K_f)${dagger}`),()=>'Início do choque não local rápido refletido'],
  [/^P_M(\^\{\(\d+\)\})?$/,(n='')=>tex=>String.raw`\pi_+(${tex})=U_M${n}`,()=>'Ponto intermediário na onda rápida refletida'],
  [/^P_\{M,(\d+)\}$/,n=>tex=>String.raw`\pi_+(${tex})=U_{M,${n}}`,()=>'Ponto intermediário na onda rápida refletida'],
  [/^P_\{M,s\}(\^\{\(\d+\)\})?$/,(n='')=>tex=>String.raw`\pi_+(${tex})=U_M${n}`,()=>'Ponto intermediário na onda lenta'],
  [/^P_K$/,()=>on(Rs),()=>'Ponto sônico da rarefação lenta'],
  [/^P_\{r,K\}$/,()=>on(Rs),()=>'Ponto na rarefação lenta'],
  [/^P_\{s,\\min\}$/,()=>on('S_s'),()=>'Mínimo da velocidade no choque lento'],
  [/^R_s\^\{\\mathrm\{nl\}\}$/,()=>meet(String.raw`\mathcal H^{\mathrm{back}}(Q^{\mathrm{forw},+})`,C('s')),()=>'Início da rarefação não local'],
  [/^J_\{1,s\}\^\{\\mathrm\{nl\}\}$/,()=>meet(String.raw`\mathcal R_s(R_s^{\mathrm{nl}})`,J),()=>'Inflexão da rarefação não local'],
  [/^P_K\^\{\\mathrm\{nl\}\}$/,()=>on('K_s'),()=>'Fim da composta não local'],
  [/^\\mathrm\{DS\}_s\^\{\\mathrm\{nl\}\}$/,()=>meet('K_s',DS),()=>'Composta não local na dupla sônica'],
  [/^P_s\^\{\\mathrm\{nl\}\}$/,()=>on(forw('U_L')),()=>'Início do choque não local'],
  [/^\\mathrm\{DS\}\^\{\\mathrm\{back\}\}$/,()=>on(DS),()=>'Hugoniot backward na dupla sônica'],
  [/^\\Sigma_\{\d+\}$/,()=>on(String.raw`\mathcal C`),()=>'Singularidade finita do campo de rarefação'],
  [/^\\Sigma_\\infty\^\{([+-])\}$/,sign=>on(String.raw`\{z_c=${sign}1\}`),()=>'Singularidade do campo de rarefação no infinito'],
  [/^\\Sigma_\{([+-]),/,sign=>tex=>`K_{${sign}}(${tex})=0`,()=>'Singularidade do campo composto'],
  [/^T_\{-,\d+\}$/,()=>on('K_-'),()=>'Tangência sônica da curva composta'],
  [/^C_\{-,\d+\}$/,()=>on('K_-'),()=>'Mudança de ramo da curva composta'],
  [/^D_\{-,\d+\}$/,()=>on('K_-'),()=>'Dobra da curva composta'],
  [/^W\^\{([su])\}_/,()=>tex=>tex,type=>type==='s'?'Separatriz estável':'Separatriz instável'],
]

/** {fullTex, description} for a point label; what the point itself says comes first for the formula. */
export function pointCard(q){
  const tex=q.tex??''
  const plain=tex.replace(/\\boldsymbol\{([+-])\}/g,'$1')
  const kindTex=kinds[q.kind]?intersectionTex(q.kind,q.family):null
  if(kindTex)return {fullTex:q.fullTex??`${tex}=${kindTex}`,description:kinds[q.kind]}
  if(q.kind==='near-double-sonic')return {fullTex:String.raw`${tex}\in K_-`,description:'Curva composta próxima da dupla sônica'}
  for(const [pattern,formula,sentence] of rules){
    const match=plain.match(pattern)
    if(match)return {fullTex:q.fullTex??formula(...match.slice(1))(tex),description:q.description??sentence(...match.slice(1))}
  }
  return {fullTex:q.fullTex??tex,description:q.description??q.inspectionLabel??null}
}
