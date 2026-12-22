// amber-pipit-72 | Armor S3
(() => {
  const F = 65536, rad = Math.PI / 2048;
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const bearing = (a,b) => Math.round(Math.atan2(b.y-a.y,b.x-a.x)/rad);
  const delta = (a,b) => ((a-b+10240)%4096)-2048;
  let rules, w, cost, goals, center, home, away, roles, memory, enemyBase;
  const tile = p => Math.floor(p.x/F)+w*Math.floor(p.y/F);
  const point = i => ({x:(i%w+.5)*F,y:(Math.floor(i/w)+.5)*F});

  // Reverse travel costs. Integer buckets keep preprocessing bounded on road grids.
  function field(goal) {
    const n = cost.length, dist = new Int32Array(n).fill(1e8);
    const next = new Int32Array(n).fill(-1);
    let root = tile(goal);
    if (!cost[root]) {
      let best = Infinity;
      for(let i=0;i<n;i++) if(cost[i] && distance(point(i),goal)<best) {
        root=i; best=distance(point(i),goal);
      }
    }
    const queue = [[root]];
    dist[root]=0;
    const steps=[1,-1,w,-w,w+1,w-1,1-w,-1-w];
    for(let d=0;d<queue.length;d++) {
      const batch=queue[d];
      if(!batch) continue;
      for(const i of batch) {
        if(dist[i]!==d) continue;
        for(const step of steps) {
          const j=i+step;
          if(!cost[j] || Math.abs(i%w-j%w)>1) continue;
          const diagonal=step!==1 && step!==-1 && Math.abs(step)!==w;
          const dx=j%w-i%w;
          if(diagonal && (!cost[i+dx] || !cost[j-dx])) continue;
          const nd=d+Math.round((cost[i]+cost[j])*(diagonal ? .71 : .5));
          if(nd>=dist[j]) continue;
          dist[j]=nd; next[j]=i;
          (queue[nd] ||= []).push(j);
        }
      }
    }
    return {goal,dist,next};
  }

  function clear(a,b) {
    const count=Math.ceil(distance(a,b)*5/F);
    for(let k=1;k<count;k++) {
      if(!cost[tile({x:a.x+(b.x-a.x)*k/count,y:a.y+(b.y-a.y)*k/count})]) return false;
    }
    return true;
  }

  function waypoint(u,path) {
    let i=tile(u), p=point(i);
    for(let step=0;step<6 && path.next[i]>=0;step++) {
      i=path.next[i];
      const candidate=point(i);
      if(step && !clear(u,candidate)) break;
      p=candidate;
    }
    return p;
  }

  function hello(h) {
    rules=h.rules; w=h.map.width;
    cost=Uint8Array.from(h.map.terrain,t=>{
      const speed=rules.terrainSpeed[t];
      return speed>0 ? Math.round(10*F/speed) : 0;
    });
    const heavy=h.units.every(u=>u.kind==="mbt");
    const sites=heavy ? [h.objectives.reduce((a,b)=>a.weight>b.weight?a:b)] : h.objectives;
    goals=sites.map(field);
    center=goals.reduce((a,b)=>a.goal.weight>b.goal.weight?a:b);
    const start=tile(h.units[0]);
    [home,away]=goals.filter(g=>g!==center).sort((a,b)=>a.dist[start]-b.dist[start]);
    home ||= center; away ||= home;
    const spawn=h.map.spawns[1-h.side];
    enemyBase={x:spawn[0]*F,y:spawn[1]*F};
    roles={}; memory={};
    const carriers=h.units.filter(u=>u.kind==='apc').sort((a,b)=>
      home.dist[tile(a)]-center.dist[tile(a)]-home.dist[tile(b)]+center.dist[tile(b)]);
    for(const u of h.units) {
      roles[u.id]=u===carriers[0]?home:u.kind==='scout'?away:center;
      memory[u.id]={jam:0,escape:0};
    }
  }

  function order(u,o,live) {
    const spec=rules.units[u.kind], gun=spec.gun, state=memory[u.id];
    let path=roles[u.id];
    // Replace a fallen centre guard before committing to the far flank.
    if(!live.some(v=>roles[v.id]===center) &&
       (path===away || live.length===1)) path=center;
    const goal=path.goal, range=distance(u,goal);
    let target, best=-Infinity;
    for(const c of o.contacts) {
      if(c.kind==='drone' && !gun.antiAir) continue;
      const d=distance(u,c);
      const value=(d<=gun.maxRange?50:0)+(c.seenBy.includes(u.id)?8:0)
        +(c.kind==='mbt'?8:c.kind==='apc'?5:0)-d/F-12*c.hpFrac/F;
      if(value>best) {target=c; best=value;}
    }
    const cmd={id:u.id};
    let face=enemyBase;
    if(target) {
      const d=distance(u,target);
      const lead=Math.max(0,d/ gun.shellSpeed-.5)*target.speed;
      face={x:Math.round(target.x+lead*Math.cos(target.heading*rad)),
            y:Math.round(target.y+lead*Math.sin(target.heading*rad))};
      if(!u.reload && u.ammo!==0 && d<gun.maxRange &&
         Math.abs(delta(bearing(u,face),u.turret))<=gun.aimTolerance) {
        const dx=face.x-u.x, dy=face.y-u.y;
        const blocked=live.some(v=>{
          if(v===u) return false;
          const x=v.x-u.x,y=v.y-u.y, dot=x*dx+y*dy;
          return dot>0 && dot<dx*dx+dy*dy &&
            Math.abs(x*dy-y*dx)<distance(u,face)*(rules.units[v.kind].radius+.15*F);
        });
        if(!blocked) cmd.fire=[face.x,face.y];
      }
    }
    cmd.aimAt=[face.x,face.y];
    let dest=waypoint(u,path);
    let hold=range<goal.radius*(u.kind==='mbt' ? .81 : .56);
    for(const shell of o.incoming) {
      if(distance(u,shell)>4*F) continue;
      const angle=u.heading*rad;
      const sign=(u.x-shell.x)*Math.cos(angle)+(u.y-shell.y)*Math.sin(angle);
      cmd.throttle=sign<0?-F:F;
      return cmd;
    }
    if(hold) {
      if(u.kind==='mbt' || target) dest=face;
    } else {
      state.jam=u.blocked?state.jam+2:Math.max(0,state.jam-1);
      if(state.jam>12) {state.escape=14; state.jam=0;}
      if(state.escape>0) {
        state.escape--;
        cmd.throttle=-F; cmd.steer=u.id%2?F:-F;
        return cmd;
      }
    }
    const turn=delta(bearing(u,dest),u.heading);
    cmd.steer=Math.round(F*Math.max(-1,Math.min(1,turn/spec.turnRate)));
    if(!hold && Math.abs(turn)<900)
      cmd.throttle=Math.round(F*Math.max(.18,Math.cos(turn*rad)**2));
    return cmd;
  }

  globalThis.controller={
    name:'amber-pipit-72',
    draft(h){return !h.map.terrain.includes(8) ? ['mbt','mbt','mbt'] : ['apc','mbt','apc','scout'];},
    hello,
    tick(o){
      if(!o.canMove) return {units:[]};
      const live=o.units.filter(u=>u.alive);
      return {units:live.map(u=>order(u,o,live))};
    }
  };
})();
