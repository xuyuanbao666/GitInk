import { Color, Group, Mesh } from 'three'
import { Brush, clamp, daylight, painted, scalar } from './brush.js'
import { sword, createWake } from './sword.js'
import { robes } from './robes.js'

const header = /* glsl */ `
  uniform float uTime, uTurn, uBoost;
  uniform vec3 uTint;
`

// The cloth follows the rider at the seam and picks up wind with distance.
// Keep the floating hair and bands laterally separated during turns.
const deformation = /* glsl */ `
  float kind=ink.x;
  float k=ink.y;
  float phase=ink.z;
  float time=uTime;
  float force=1.+uBoost*.55;
  vec3 p = transformed;
  if (kind==2.) {
    float sway = sin(3.8*time-5.3*k+phase)*.024;
    p.y += k*k*(sway+.064*uBoost+.016*sin(6.8*time+3.0*phase));
    p.x += k*k*(.065*sin(3.*time-3.*k)-.28*uTurn);
    p.z += k*k*.022*sin(1.94*time+phase);
  }
  if(kind==3. || kind==4.) {
    float wave=sin(time*4.6-k*7.4+.3*phase);
    float flutter=cos(time*6.5-k*9.4+phase);
    float a=k*(kind==3.? .145 : .085);
    p.x += a*(sin(3.*time-4.3*k)+.44*wave)*force-uTurn*k*k*.38;
    p.y += a*(.68*wave+.34*flutter+.74*uBoost);
    p.z += k*.035*flutter;
  }
  if(kind==5.) {
    p.x+=k*(.119*sin(time*3.4-k*5.6)-uTurn*.77);
    p.y+=k*(.042*cos(time*5.1-k*4.7+phase*k)+.093*uBoost);
  }
  if(kind==7.) {
    float r=smoothstep(.19,.69,abs(p.x));
    p.y+=r*(.047*sin(2.*time+phase)+uTurn*.14*phase);
    p.z+=r*(.035*sin(1.75*time+phase)+uBoost*.074);
  }
  if((kind>.5 && kind<4.5) || kind==7.) {
    float height=smoothstep(.11,1.86,p.y);
    p.y+=height*.011*sin(3.27*time);
    p.x+=height*(.124*uTurn+.017*sin(1.96*time));
    p.z-=height*(.132*uBoost+.014*sin(2.23*time));
  }
  transformed=p;
  if(kind==6.) vColor.rgb*=1.+.25*sin(time*5.+p.z*11.);
  else vColor.rgb*=uTint;
`

export function createRider(settings = {}) {
  const root = new Group()
  root.name = 'Cloud rider'
  const low = settings.quality === 'low'
  const paintedSilk = new Brush(low)
  robes(paintedSilk)
  sword(paintedSilk)
  const uniforms = {
    uTime: scalar(0),
    uTurn: scalar(0),
    uBoost: scalar(0),
    uTint: scalar(new Color()),
  }
  const model = new Mesh(paintedSilk.build(), painted('Rider inks', uniforms, header, deformation))
  model.name = 'Silk, blade and jade'
  const wake = createWake(uniforms, low)
  root.add(model, wake)

  function update(dt, t, { bank = 0, boost = 0, settings: options = settings } = {}) {
    uniforms.uTime.value += dt * (options.reducedMotion ? 0.36 : 1 + boost * 0.42)
    uniforms.uTurn.value += (clamp(bank, -1, 1) - uniforms.uTurn.value) * (1 - Math.exp(-6.8 * dt))
    uniforms.uBoost.value += (Number(boost) - uniforms.uBoost.value) * (1 - Math.exp(-5 * dt))
    const daylightWeight = daylight(options.hour ?? 12)
    uniforms.uTint.value.setRGB(
      0.46 + daylightWeight * 0.57,
      0.62 + daylightWeight * 0.39,
      0.81 + daylightWeight * 0.17,
    )
  }

  function dispose() {
    for (const child of [model, wake]) {
      child.geometry.dispose()
      child.material.dispose()
    }
    root.clear()
  }

  return { root, update, dispose }
}
