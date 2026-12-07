const topo=require('topojson-client'),{geoContains}=require('d3-geo');
const land50=topo.feature(require('world-atlas/land-50m.json'),require('world-atlas/land-50m.json').objects.land);
const land110=topo.feature(require('world-atlas/land-110m.json'),require('world-atlas/land-110m.json').objects.land);
const map=[];
for(let lon=50;lon<=325;lon+=1.15)for(let lat=4;lat<=74;lat+=0.95){const L=lon>180?lon-360:lon;if(geoContains(land50,[L,lat]))map.push([+lon.toFixed(2),+lat.toFixed(2)]);}
const globe=[];
for(let lat=-80;lat<=80;lat+=2.2){const step=2.2/Math.max(.25,Math.cos(lat*Math.PI/180));for(let lon=-180;lon<180;lon+=step)if(geoContains(land110,[lon,lat]))globe.push([+lon.toFixed(1),+lat.toFixed(1)]);}
require('fs').writeFileSync('dots.json',JSON.stringify({map,globe}));
console.log(map.length,globe.length);
