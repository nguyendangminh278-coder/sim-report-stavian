import { useId } from 'react';
import type { Topic } from '../lib/bulletins';

const palette = {
  cu: ['#25120f','#813d25','#e0874d','#ffe0b0','#aa502b','#492017'],
  al: ['#192b3b','#495f74','#b3c3d2','#f7ffff','#829bb1','#263a51'],
  zn: ['#162f30','#466d70','#9bbdb8','#eefff4','#75918d','#203e3e'],
  other: ['#1e332d','#5b614a','#d4af71','#ffefbb','#a58454','#443a28'],
};

export default function Cover({topic}: {topic: Topic}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [ink,shade,mid,light,low,deep] = palette[topic];
  const paint = (s: string) => 'url(#' + id + s + ')';
  const sheets = [ink,shade,mid,light,mid,low,deep,ink,low,mid,shade,deep];
  return (
    <svg className="bt-art" viewBox="0 0 800 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id+'wall'} x1="0" y1="0" x2="1" y2=".9">
          <stop stopColor={deep}/><stop offset=".5" stopColor={shade}/><stop offset="1" stopColor={ink}/>
        </linearGradient>
        <linearGradient id={id+'side'} x1="0" y1="0" x2="0" y2="1">
          {sheets.map((c,i)=><stop key={i} offset={i/(sheets.length-1)} stopColor={c}/>)}
        </linearGradient>
        <linearGradient id={id+'face'} x1="0" y1=".08" x2="1" y2=".9">
          {[shade,mid,light,low,shade,light,mid,deep].map((c,i)=><stop key={i} offset={i/7} stopColor={c}/>)}
        </linearGradient>
        <pattern id={id+'brush'} width="6" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 1h6M0 6h6" stroke={ink} strokeOpacity=".18" strokeWidth=".8"/>
          <path d="M0 2h6" stroke={light} strokeOpacity=".23"/>
        </pattern>
        <g id={id+'coil'}>
          <ellipse cx="294" cy="0" rx="103" ry="153" fill={paint('side')} />
          <rect width="295" height="306" y="-153" fill={paint('side')}/>
          <rect width="295" height="306" y="-153" fill={paint('brush')}/>
          {[44,242].map(x=><path key={x} d={`M${x} -153 a103 153 0 0 1 0 306 h13 a103 153 0 0 0 0 -306z`} fill={ink} opacity=".74" stroke={mid} strokeWidth="1.4"/>)}
          <g transform="scale(.675 1)">
            <circle r="153" fill={paint('face')} stroke={light} strokeWidth="2"/>
            {Array.from({length:38},(_,i)=><circle key={i} r={62+2.36*i} fill="none" stroke={ink} opacity={i % 5 === 0 ? .54 : .32} strokeWidth={i%5===0?2:1}/>)}
            <circle r="61" fill={paint('side')} stroke={light} strokeWidth="2"/>
            <path d="M-2 -60Q-68 0 -2 60A61 61 0 0 0 -2 -60" fill={ink}/>
            <path d="M13 -57Q-36 0 13 57" stroke={shade} strokeWidth="2" fill="none"/>
          </g>
        </g>
        <g id={id+'bar'} stroke={light} strokeOpacity=".42" strokeWidth="1">
          <path d="M0 0 211 -64 318 -38 106 31Z" fill={paint('face')}/>
          <path d="M0 0 106 31 100 71 5 43Z" fill={paint('wall')}/>
          <path d="M106 31 318 -38 309 6 100 71Z" fill={mid}/>
          <path d="M106 31 318 -38 309 6 100 71Z" fill={paint('brush')}/>
        </g>
      </defs>
      <rect width="800" height="340" fill={paint('wall')} />
      {topic==='cu'||topic==='al' ? <g transform="rotate(-18 400 170)">
        <use href={'#'+id+'coil'} x="-70" y="-85"/>
        <use href={'#'+id+'coil'} x="360" y="-91"/>
        <use href={'#'+id+'coil'} x="697" y="149"/>
        <use href={'#'+id+'coil'} x="228" y="204"/>
        <use href={'#'+id+'coil'} x="-206" y="237"/>
      </g> : topic==='zn' ? <g transform="translate(-45 2) scale(1.32)">
        {[0,1,2,3].map(i=><g key={i} transform={`translate(${i*22} ${188-i*48})`}>
          {[0,1,2,3].map(j=><use key={j} href={'#'+id+'bar'} x={j*116} y={j*34}/>)}
        </g>)}
      </g> : <g transform="translate(400 0) scale(.91) skewY(-5)">
        <path fill={mid} d="M-430 152 0 12 430 152V184H-430Z"/>
        <path fill={ink} stroke={light} strokeWidth="5" d="M-376 144 0 28 376 144Z"/>
        <rect x="-430" y="157" width="860" height="20" fill={paint('side')}/>
        {Array.from({length:10},(_,i)=><g key={i} transform={`translate(${i*84-378} 182)`}>
          <rect width="66" height="20" x="-33" fill={paint('side')}/>
          <rect width="49" height="240" y="20" x="-24" fill={paint('face')}/>
          {[-18,-10,-2,6,14].map(x=><path key={x} d={`M${x} 24v220`} stroke={shade} strokeWidth="4"/>)}
        </g>)}
      </g>}
    </svg>
  );
}
