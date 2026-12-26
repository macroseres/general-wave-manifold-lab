import {useModalDialog} from '../hooks/useModalDialog.js'
import {MathText} from './math/MathText.jsx'

const instructions = [
  ['Navegação principal', 'Use as abas Estados, Variedade, Parâmetros e Documentação. O ambiente selecionado fica indicado no cabeçalho. A solução física (x,t) fica dentro de Estados.'],
  ['Variedade 3D — configuração', 'Abra Parâmetros para editar os dez coeficientes do fluxo. Na Variedade, use Superfícies para controlar a visibilidade das folhas geométricas e Vista para ajustar a janela. A escala visual só altera a apresentação.'],
  ['Variedade 3D — inspeção', 'Ative Inspeção na barra do gráfico e clique em uma curva ou um ponto. O painel mostra as coordenadas, os estados projetados e os diagnósticos disponíveis. Arraste o marcador para percorrer a curva.'],
  ['Espaço de estados — dados de Riemann', 'Defina U_L e U_R usando os controles de seleção e o plano (u,v). Não confunda esses estados globais com o ponto genérico U* de exploração ou com os estados móveis U₋ e U₊ da variedade.'],
  ['Espaço de estados — construção', 'Examine as curvas de Hugoniot e os ramos de rarefação, escolha uma cadeia candidata e confira o estado intermediário U_M. Use as seções expansíveis para ver admissibilidade, proveniência e diagnósticos numéricos.'],
  ['Da cadeia 2D ao percurso 3D', 'Em Variedade → Ondas, confira a ligação intermediária e use Enquadrar cadeia 3D. Na KS, os controles separam a solução, os geradores e as continuações. A rarefação é contínua, o choque é tracejado, o gerador composto é traço-ponto e a ligação intermediária é pontilhada. O Cursor ξ=x/t, no mesmo painel, marca na cena o ponto com σ=ξ e é o mesmo cursor de Estados; Percorrer varre ξ de ponta a ponta.'],
  ['Estados — solução física', 'O botão de solução física na barra do gráfico, ou a atividade Físico, abre ao lado do plano o diagrama (x,t) e os perfis u(x,t), v(x,t) da cadeia escolhida em Ondas. Arraste o divisor para mudar a largura. O cursor nos gráficos fixa ξ=x/t e marca no plano o estado U(ξ). Ao desenhar um grupo de ondas, o ponto que percorre o grupo move o mesmo cursor. Características, no cabeçalho do diagrama, desenha as trajetórias características lentas (azul) e rápidas (vermelho). A atividade Físico mostra a expressão e as análises.'],
  ['Como interpretar os diagnósticos', 'Verifique separadamente Rankine–Hugoniot, hiperbolicidade, Lax e Liu quando disponível. Um candidato numérico não é uma solução entrópica certificada. Valores ausentes ou inconclusivos não significam zero nem aprovação.'],
  ['Experimentos', 'Em Experimento, abra um exemplo ou use Abrir arquivo… e Salvar em arquivo…, no topo do menu. O arquivo guarda o fluxo, U_L, U_R, as camadas ligadas e, quando escolhidas, a cadeia e a janela do plano. Ao abrir, Manter o que está ativo não muda nenhuma camada; Restaurar o padrão volta tudo ao início e liga só as camadas do experimento.'],
  ['Documentação matemática', 'Abra Documentação na navegação central. Use o índice para localizar definições, equações, cadeias candidatas e limitações numéricas. A Documentação não substitui o Manual operacional.']
]

const englishInstructions = [
  ['Main navigation', 'Use the States, Manifold, Parameters, and Documentation tabs. The current workspace is highlighted in the header. The physical solution (x,t) is part of States.'],
  ['3D manifold setup', 'Open Parameters to edit the ten coefficients of the general quadratic flux. The sampling window limits the computed domain. The visual scale changes how the geometry is displayed. Use the surface controls to show or hide geometric objects.'],
  ['3D manifold inspection', 'Turn on Inspection, then click a point or curve in the scene. The panel shows the selected coordinates, projected states, and available diagnostics. Drag the inspection marker to follow a curve.'],
  ['State space and Riemann data', 'Place U_L and U_R using the state controls and the (u,v) plane. These are the initial states of the Riemann problem. U₋ and U₊ are the projections of the selected point on the manifold.'],
  ['State space and wave chains', 'Examine the Hugoniot and rarefaction branches, select a candidate chain, and check its intermediate state U_M. Expand the corresponding sections to see admissibility, wave origins, and numerical diagnostics.'],
  ['From the 2D chain to the 3D path', 'In Manifold → Waves, check the intermediate connection and fit the chain in the 3D view. For KS, separate controls show the solution, generators, and continuations. Rarefactions are solid, shocks dashed, composite generators dash-dot, and the intermediate connection dotted. The ξ=x/t cursor in the same panel marks the point with σ=ξ in the scene and is the same cursor as in States; Sweep runs ξ from end to end.'],
  ['Physical solution in States', 'The physical-solution button in the plot toolbar, or the Physical Space activity, opens the (x,t) diagram and the profiles u(x,t), v(x,t) of the chain chosen in Waves beside the plane. Drag the divider to change its width. The cursor in the plots fixes ξ=x/t and marks the state U(ξ) on the plane. While a wave group is being drawn, the point that runs along the group drives the same cursor. Characteristics, in the diagram header, draws the slow (blue) and fast (red) characteristic paths. The Physical Space activity shows the expression and the analyses.'],
  ['Reading numerical diagnostics', 'Check Rankine–Hugoniot, hyperbolicity, Lax, and Liu individually when available. Numerical candidates need further evidence for an entropy certificate. Missing or inconclusive values do not indicate zero or a passed check.'],
  ['Experiments', 'Use the Experiment menu to open an example, or Open file… and Save to file… at its top. The file keeps the flux, U_L, U_R, the layers that are on and, when chosen, the chain and the plane window. When opening, Keep what is active changes no layer; Restore defaults starts afresh and turns on only the experiment\'s layers. Export the current configuration before changing several parameters if you want to reproduce the same setup later.'],
  ['Mathematical documentation', 'Open Documentation and use the contents or search to find definitions, equations, candidate chains, and numerical limitations. Use this manual for operating instructions.'],
]

export default function UserManualDialog({open,onClose,language='pt'}) {
  const dialog=useModalDialog(open,onClose)
  if (!open) return null
  const english=language==='en'
  return <div className="helpBackdrop" onMouseDown={onClose}>
    <section ref={dialog} tabIndex={-1} className="helpDialog manualDialog" role="dialog" aria-modal="true" aria-labelledby="manual-title" translate="no" onMouseDown={event=>event.stopPropagation()}>
      <header className="helpHeader"><div><h2 id="manual-title">{english?'User Manual':'Manual do usuário'}</h2><p>{english?'Operating guide to the scientific workspaces':'Guia operacional dos ambientes científicos'}</p></div><button type="button" onClick={onClose}>{english?'Close':'Fechar'}</button></header>
      <div className="helpBody">{(english?englishInstructions:instructions).map(([title,description],i)=><section key={title}><h3>{i+1}. {title}</h3><p><MathText translated>{description}</MathText></p></section>)}</div>
    </section>
  </div>
}
