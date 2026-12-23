// Vox runtime: SVG filters for the paper collage look. scene.html loads it after board.js and before engine.js.
//   filter:url(#torn)   a scissor-cut paper edge (put it on a ::before layer, never on text)
//   filter:url(#shaky)  felt-marker wobble; engine.js gives it a new seed every 8 frames, so ink boils
//   filter:url(#cut)    a cut-out print: halftone dots where the picture is dark, a white scissor edge, a soft shadow
//   filter:url(#paint)  poster paint: dry-brush streaks and a broken edge
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <filter id="torn" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="4" seed="3"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>
  <filter id="shaky" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence class="boil-seed" type="fractalNoise" baseFrequency=".018 .05" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
  <filter id="cut" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
    <feColorMatrix in="SourceGraphic" type="saturate" values="0" result="g"/>
    <feComponentTransfer in="g" result="gc"><feFuncR type="linear" slope="1.25" intercept="-.12"/><feFuncG type="linear" slope="1.25" intercept="-.12"/><feFuncB type="linear" slope="1.25" intercept="-.12"/></feComponentTransfer>
    <feImage width="7" height="7" result="dot" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='7' height='7'%3E%3Ccircle cx='0' cy='0' r='2' fill='%231d1c20'/%3E%3Ccircle cx='7' cy='0' r='2' fill='%231d1c20'/%3E%3Ccircle cx='0' cy='7' r='2' fill='%231d1c20'/%3E%3Ccircle cx='7' cy='7' r='2' fill='%231d1c20'/%3E%3Ccircle cx='3.5' cy='3.5' r='2' fill='%231d1c20'/%3E%3C/svg%3E"/>
    <feTile in="dot" result="dots"/>
    <feColorMatrix in="gc" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -.25 -.6 -.15 0 .9" result="dark"/>
    <feComposite in="dots" in2="dark" operator="in" result="d1"/><feComposite in="d1" in2="SourceAlpha" operator="in" result="d2"/>
    <feComponentTransfer in="d2" result="d3"><feFuncA type="linear" slope=".55"/></feComponentTransfer>
    <feComposite in="gc" in2="SourceAlpha" operator="in" result="body"/>
    <feMerge result="ht"><feMergeNode in="body"/><feMergeNode in="d3"/></feMerge>
    <feMorphology in="SourceAlpha" operator="dilate" radius="7" result="fat"/>
    <feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="7" result="nz"/>
    <feDisplacementMap in="fat" in2="nz" scale="6" result="fatR"/>
    <feFlood flood-color="#f6f4ee"/><feComposite in2="fatR" operator="in" result="edge"/>
    <feGaussianBlur in="fatR" stdDeviation="6"/><feOffset dx="5" dy="8" result="sh0"/>
    <feFlood flood-color="#28241e" flood-opacity=".34"/><feComposite in2="sh0" operator="in" result="shadow"/>
    <feMerge><feMergeNode in="shadow"/><feMergeNode in="edge"/><feMergeNode in="ht"/></feMerge></filter>
  <filter id="paint" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency=".004 .09" numOctaves="2" seed="5" result="st"/>
    <feColorMatrix in="st" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -.6 .34" result="streak"/>
    <feComposite in="streak" in2="SourceAlpha" operator="in" result="lit"/>
    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="9" result="nz"/>
    <feDisplacementMap in="SourceGraphic" in2="nz" scale="12" result="rough"/>
    <feMerge><feMergeNode in="rough"/><feMergeNode in="lit"/></feMerge></filter>
  <marker id="arrowhead" viewBox="-12 -10 14 20" refX="0" refY="0" markerWidth="5" markerHeight="7" orient="auto" markerUnits="strokeWidth">
    <path d="M-10 -7 L0 0 L-10 7" fill="none" stroke="#1d1c20" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></marker>
</defs></svg>`);
