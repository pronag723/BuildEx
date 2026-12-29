function Book({offset, cover}) {
  return <g transform={offset}>
    <g strokeLinejoin="round" strokeWidth="2">
      <path d="M28 40 95 11 192 35 125 67Z" fill={cover} stroke="#929292"/>
      <path d="M28 40 125 67V88L28 61Z" fill="#303030" stroke="#303030"/>
      <path d="M125 68 190 37V55L125 87Z" fill="#c6c6c6" stroke="#505050"/>
    </g>
  </g>;
}

export default function Enchanter() {
  return <svg className="academy-enchanter" viewBox="0 0 220 170" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 128 90 91 220 122 131 166Z" fill="#fff" opacity=".045"/>
    <path d="M13 136 89 105 209 131 128 163Z" fill="#000" opacity=".55"/>
    <g className="academy-books" transform="translate(-13 50) scale(1.12 .78)">
      <Book offset="translate(0 51)" cover="#343944"/>
      <Book offset="translate(5 29)" cover="#535353"/>
      <Book offset="translate(1 7)" cover="#444b58"/>
    </g>
    {Array.from({length:22},(_,i)=><rect key={i} x={12+(i*47)%194} y={52+i*31%82} width={i%3+2} height={i%3+2}
      className="academy-dust" fill={i%2?"#a2edff":"#ffdc92"} style={{animationDelay:-i*.41+"s"}}/>)}
  </svg>;
}
