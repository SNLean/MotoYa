import { Image } from 'expo-image';

function rueda(x: number) {
  return `<g transform="translate(${x} 91)">
    <circle r="21" fill="#e8f3ee" stroke="#20322d" stroke-width="8"/>
    <circle r="16" fill="none" stroke="#809b91" stroke-width="2"/>
    <path d="M0-16V16M-16 0H16M-11-11L11 11M-11 11L11-11" stroke="#809b91" stroke-width="1.5"/>
    <circle r="6" fill="#637c74" stroke="#20322d" stroke-width="2"/>
  </g>`;
}

const moto = `data:image/svg+xml;base64,${btoa(`
<svg xmlns="http://www.w3.org/2000/svg" width="642" height="378" viewBox="0 0 214 126">
  <circle cx="107" cy="62" r="60" fill="#dbf5e8"/>
  <path fill="#a4d5bf" opacity=".52" d="M8 96V66h13V44h9v-6h4v6h8v12h10V34h17v22h12V44h12v25h28V58h26V38h15V25h4v13h7v20h9V49h14v26h10v21Z"/>
  <path stroke="#f4fff9" stroke-width="3" d="M27 51v6m8-6v6m22-15v6m6-6v6m91-3v6m10-6v6m24 6v7"/>
  <ellipse cx="107" cy="116" rx="94" ry="5" fill="#74a993" opacity=".35"/>
  ${rueda(54)}
  ${rueda(162)}
  <g stroke="#20322d" stroke-linejoin="round" stroke-linecap="round" fill="none">
    <path d="M54 91l28-33 23 35H54M91 59h42l-14 34h-14" stroke-width="6"/>
    <path d="M54 91l21-30M162 91l-23-49-6-13h-12" stroke-width="7"/>
    <path d="M54 91l21-30M162 91l-15-32" stroke="#b3c8bf" stroke-width="3"/>
    <path d="M138 38l10-16" stroke-width="2"/>
    <ellipse cx="149" cy="20" rx="6" ry="4" fill="#38564c" stroke-width="2"/>
    <path d="M136 73q20-23 43-7l-2 3q-20-11-37 7Z" fill="#169864" stroke-width="2"/>
    <path d="M128 68q23 33-11 33H65" stroke-width="6"/>
    <path d="M128 68q23 33-11 33H65" stroke="#a2b6ae" stroke-width="3"/>
    <path d="M38 94l54 4v7H38Z" fill="#718780" stroke-width="2"/>
    <path d="M43 97l43 3" stroke="white" stroke-width="1.5"/>
    <path d="M98 66h26l-7 23h-14Z" fill="#536761" stroke-width="3"/>
    <path d="M102 72h18m-16 5h14m-12 5h11" stroke="#bfd0ca" stroke-width="2"/>
    <circle cx="105" cy="91" r="11" fill="#829d93" stroke-width="3"/>
    <circle cx="105" cy="91" r="6" fill="#c9d9d2"/>
    <path d="M40 60l-7 6" stroke="#d46746" stroke-width="6"/>
    <path d="M33 60q11-9 27-7l43 5-10 20H78Q65 56 33 63Z" fill="#118458" stroke-width="3"/>
    <path d="M43 49q0-4 6-4l39 6h17l-6 9H55q-12 0-12-11Z" fill="#38463f" stroke-width="3"/>
    <path d="M94 57q12-20 32-16 11 2 12 16 0 10-15 10h-18q-14 0-11-10Z" fill="#12a66c" stroke-width="3"/>
    <path d="M102 55q11-11 23-9" stroke="#89e7b7" stroke-width="3"/>
    <path d="M110 59h14" stroke="#fff4cf" stroke-width="3"/>
    <path d="M140 43q0-10 14-10v19q-14 0-14-9Z" fill="#136846" stroke-width="3"/>
    <ellipse cx="155" cy="42.5" rx="4" ry="9" fill="#ffe7a8" stroke-width="2"/>
  </g>
</svg>`)}`;

export function MarketVacio() {
  return <Image source={{ uri: moto }} accessible={false} style={{ width: 214, height: 126 }} />;
}
