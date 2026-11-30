'use client';

import {useId} from 'react';

const C={ink:'#183859',blue:'#557ded',pale:'#e6efff',mint:'#a5ddce',orange:'#ef9a68',cream:'#fff5df',line:'#a8bbd3'};

/** Original decorative research scenes. index: reasoning, agents, efficient, world, science, reliability. */
export function DirectionIllustration({index,compact=false}:{index:number;compact?:boolean}){
 const uid=useId().replace(/:/g,'');const scene=((index%6)+6)%6;
 return <svg className={'direction-illustration'+(compact?' direction-illustration--compact':'')} viewBox="0 0 280 180" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <defs><linearGradient id={uid+'bg'} x1="31" y1="22" x2="239" y2="160" gradientUnits="userSpaceOnUse"><stop stopColor="#f2f6ff"/><stop offset="1" stopColor="#e3f2ed"/></linearGradient><linearGradient id={uid+'planet'} x1="119" y1="48" x2="216" y2="139"><stop stopColor="#8fb1ff"/><stop offset="1" stopColor="#567cdd"/></linearGradient></defs>
  <path d="M43 39C66 11 111 31 137 24C165 17 210 9 234 43C259 78 241 99 248 124C256 155 203 160 171 153C139 146 94 170 61 148C27 125 25 62 43 39Z" fill={'url(#'+uid+'bg)'}/>
  <g stroke={C.line} strokeWidth="1" opacity=".45"><path d="M45 68H52M48.5 64.5V71.5M228 35H235M231.5 31.5V38.5M213 145H220M216.5 141.5V148.5"/><circle cx="76" cy="35" r="2"/><circle cx="244" cy="91" r="2"/><path d="M41 132L44 135L41 138L38 135Z"/></g>
  {scene===0&&<g stroke={C.ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
   <path d="M60 130C86 130 83 91 111 91S130 49 157 49H205" stroke={C.blue} strokeWidth="13" opacity=".12"/>
   <path d="M60 130C86 130 83 91 111 91S130 49 157 49H205" stroke={C.blue} strokeWidth="2.5"/>
   <path d="M112 91C150 91 144 130 187 130" stroke={C.line} strokeDasharray="4 5"/>
   <path d="M93 90C103 90 95 53 116 49" stroke={C.line} strokeDasharray="4 5"/>
   <rect x="40" y="109" width="39" height="42" rx="7" fill="white"/><path d="M49 119H67M49 126H63M49 133H58" stroke={C.line}/>
   <circle cx="112" cy="91" r="13" fill={C.mint}/><path d="M107 91H117M112 86V96" stroke={C.ink}/>
   <rect x="141" y="33" width="33" height="32" rx="7" fill="white" transform="rotate(-8 141 33)"/><path d="M149 49L154 53L162 42" stroke={C.blue}/>
   <circle cx="210" cy="49" r="20" fill={C.cream}/><circle cx="210" cy="49" r="11" stroke={C.orange}/><circle cx="210" cy="49" r="3" fill={C.orange} stroke="none"/>
   <path d="M185 121L194 130L185 139" stroke={C.orange}/><path d="M195 121L204 130L195 139" stroke={C.orange}/>
   <path d="M119 36L123 32L126 37M130 36L132 30" stroke={C.orange}/><path d="M201 30L204 24M221 32L226 28" stroke={C.orange}/>
  </g>}
  {scene===1&&<g stroke={C.ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
   <ellipse cx="144" cy="147" rx="89" ry="9" fill={C.line} opacity=".15" stroke="none"/>
   <path d="M53 132H230M69 132V149M214 132V149"/>
   <path d="M90 73C90 68 94 65 99 65H180C185 65 188 68 188 73V119H90Z" fill="white"/><path d="M98 75H180V111H98Z" fill={C.pale} stroke="none"/>
   <path d="M84 119H195L203 129H77Z" fill={C.mint}/><path d="M126 122H153" stroke={C.blue}/>
   <rect x="111" y="81" width="53" height="24" rx="4" fill="white"/><path d="M120 90L125 94L120 98M133 97H146" stroke={C.blue}/>
   <path d="M70 84C67 67 76 53 94 47M182 46C204 46 211 66 208 83" stroke={C.line} strokeDasharray="3 5"/>
   <rect x="49" y="73" width="31" height="33" rx="7" fill={C.cream}/><path d="M59 86L63 90L70 81M57 98H71" stroke={C.orange}/>
   <rect x="93" y="28" width="39" height="28" rx="6" fill="white" transform="rotate(-6 93 28)"/><path d="M101 38H120M101 45H114" stroke={C.line}/>
   <circle cx="167" cy="40" r="15" fill={C.mint}/><path d="M159 40H175M167 32V48" stroke={C.blue}/>
   <rect x="199" y="83" width="30" height="29" rx="6" fill="white"/><circle cx="211" cy="94" r="5" stroke={C.orange}/><path d="M215 98L221 104" stroke={C.orange}/>
   <path d="M68 114H82V128H68Z" fill={C.orange}/><path d="M82 116H86C91 116 91 124 86 124H82"/>
  </g>}
  {scene===2&&<g stroke={C.ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
   <path d="M90 74H69V57M90 111H61V130M184 73H214V51M184 110H224V133M123 48V30M154 48V25M121 133V151M156 133V151" stroke={C.line}/>
   <circle cx="69" cy="53" r="5" fill={C.mint}/><circle cx="61" cy="135" r="5" fill={C.orange}/><circle cx="214" cy="46" r="5" fill={C.orange}/><circle cx="224" cy="138" r="5" fill={C.mint}/>
   <rect x="91" y="48" width="94" height="86" rx="15" fill="white"/><rect x="105" y="62" width="66" height="58" rx="9" fill={C.pale}/>
   <g stroke={C.blue}><path d="M113 47V39M128 47V39M145 47V39M162 47V39M113 134V142M128 134V142M145 134V142M162 134V142M90 66H82M90 83H82M90 100H82M90 117H82M185 66H193M185 83H193M185 100H193M185 117H193"/></g>
   <rect x="115" y="73" width="19" height="16" rx="3" fill={C.blue} stroke="none"/><rect x="141" y="73" width="19" height="16" rx="3" fill={C.mint} stroke="none"/><rect x="115" y="96" width="19" height="14" rx="3" fill={C.mint} stroke="none"/><rect x="141" y="96" width="19" height="14" rx="3" fill={C.orange} stroke="none"/>
   <path d="M42 77H70V104H42Z" fill="white"/><path d="M48 85H63M48 92H58M48 99H65" stroke={C.line}/>
   <path d="M208 82L214 74L219 82L227 85L219 89L215 97L210 90L203 87Z" fill={C.cream} stroke={C.orange}/>
  </g>}
  {scene===3&&<g stroke={C.ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
   <ellipse cx="153" cy="94" rx="100" ry="35" transform="rotate(-17 153 94)" stroke={C.line} strokeDasharray="4 5"/>
   <circle cx="151" cy="89" r="51" fill={'url(#'+uid+'planet)'}/>
   <path d="M102 104C127 92 145 117 165 107C181 100 190 103 198 109" stroke="#c0d6ff"/>
   <path d="M114 119L132 94L143 105L162 78L187 118" fill={C.mint} stroke="#d6efe6"/>
   <path d="M125 54C158 45 180 70 186 95M112 66C138 56 158 82 165 112" stroke="#cfddff" opacity=".6"/>
   <path d="M111 81C124 87 143 85 157 78C172 70 182 71 193 73" stroke="#cfddff" opacity=".6"/>
   <rect x="121" y="113" width="12" height="15" rx="2" fill="white"/><rect x="139" y="105" width="14" height="24" rx="2" fill={C.cream}/><path d="M146 111V116M125 118V122" stroke={C.blue}/>
   <circle cx="59" cy="78" r="18" fill="white"/><path d="M47 78C54 67 65 67 72 78C65 89 54 89 47 78Z" fill={C.pale}/><circle cx="59" cy="78" r="4" fill={C.orange} stroke="none"/>
   <path d="M75 94L88 106M82 114L94 103M77 112L84 120" stroke={C.line}/>
   <circle cx="217" cy="125" r="11" fill={C.orange}/><path d="M208 134L202 145H225" stroke={C.blue}/>
   <path d="M217 38V51M211 44H223M82 37V45M78 41H86" stroke={C.orange}/><circle cx="222" cy="76" r="4" fill={C.mint} stroke="none"/>
  </g>}
  {scene===4&&<g stroke={C.ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
   <ellipse cx="143" cy="148" rx="87" ry="8" fill={C.line} opacity=".15" stroke="none"/><path d="M49 138H235"/>
   <path d="M72 73V112C72 121 91 121 91 112V73" fill="white"/><path d="M70 73H93M75 97H88"/>
   <path d="M76 99V111C76 116 87 116 87 111V99Z" fill={C.mint} stroke="none"/>
   <path d="M105 61V109C105 122 125 122 125 109V61" fill="white"/><path d="M102 61H128M108 89H122"/>
   <path d="M109 91V109C109 116 121 116 121 109V91Z" fill={C.orange} stroke="none"/>
   <path d="M65 130H134V138H65Z" fill={C.blue}/><path d="M69 129V123M129 129V123"/>
   <path d="M175 57L191 72L183 83L167 68Z" fill={C.blue}/><path d="M169 67L159 80L169 88L179 78" fill="white"/>
   <path d="M189 75C213 97 205 122 176 125" stroke={C.blue} strokeWidth="9"/><path d="M160 137H209L202 127H168Z" fill={C.mint}/><path d="M155 112H183M165 106V112M173 90L165 103"/>
   <circle cx="75" cy="45" r="5" fill={C.mint}/><circle cx="102" cy="36" r="7" fill={C.cream}/><circle cx="127" cy="47" r="5" fill={C.orange}/><path d="M80 43L95 38M109 39L122 45" stroke={C.line}/>
   <path d="M219 52L222 45L225 52L232 55L225 58L222 65L219 58L212 55Z" fill={C.cream} stroke={C.orange}/>
  </g>}
  {scene===5&&<g stroke={C.ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
   <path d="M144 42L188 58V92C188 117 170 133 144 143C118 133 100 117 100 92V58Z" fill={C.mint}/>
   <path d="M144 51L179 64V91C179 111 164 124 144 133C124 124 109 111 109 91V64Z" fill="white"/>
   <circle cx="144" cy="88" r="23" fill={C.pale} stroke="none"/><path d="M131 88L141 98L158 78" stroke={C.blue} strokeWidth="4"/>
   <rect x="47" y="53" width="36" height="43" rx="5" fill="white" transform="rotate(-8 47 53)"/><path d="M55 64L71 62M56 72L72 70M57 80L66 79" stroke={C.line}/>
   <path d="M82 74H94M196 83H211V99" stroke={C.line} strokeDasharray="3 5"/>
   <rect x="202" y="101" width="33" height="30" rx="6" fill={C.cream}/><path d="M210 101V96C210 86 227 86 227 96V101"/><circle cx="219" cy="114" r="3" fill={C.orange} stroke="none"/><path d="M219 117V121" stroke={C.orange}/>
   <rect x="56" y="110" width="30" height="23" rx="5" fill={C.orange} stroke="none"/><path d="M63 122L68 126L78 116" stroke="white"/>
   <path d="M203 45V55M198 50H208" stroke={C.blue}/><circle cx="92" cy="121" r="2" fill={C.blue} stroke="none"/>
  </g>}
 </svg>;
}
