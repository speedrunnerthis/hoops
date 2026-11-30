*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden;background:#0d0d12;color:#fff;
  font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;user-select:none}
#c{position:fixed;inset:0;width:100%;height:100%;display:block}
.hide{display:none!important}

/* ---------- Screens (login, menu, stats, queue) ---------- */
.screen{position:fixed;inset:0;z-index:10;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(ellipse at 50% 30%,#2a1a10 0%,#0d0d12 70%)}
.card{width:min(92vw,380px);padding:28px;border-radius:16px;text-align:center;
  background:#16161dcc;border:1px solid #ffffff18;backdrop-filter:blur(8px);
  display:flex;flex-direction:column;gap:12px}
h1{margin:0;font-size:30px;letter-spacing:2px;text-transform:uppercase;color:#ff7a2a}
.sub{margin:0;color:#aab;font-size:14px}
.help{margin:8px 0 0;color:#889;font-size:12px;line-height:1.5}

input{padding:12px 14px;border-radius:10px;border:1px solid #ffffff22;background:#0d0d12;
  color:#fff;font-size:15px;outline:none}
input:focus{border-color:#ff7a2a}
button{padding:12px 16px;border:0;border-radius:10px;background:#d9611a;color:#fff;
  font-size:15px;font-weight:700;cursor:pointer;transition:transform .08s,background .15s}
button:hover{background:#ef7326}
button:active{transform:scale(.97)}
button.ghost{background:transparent;border:1px solid #ffffff2a;color:#ccd}
button.ghost:hover{background:#ffffff10}
.row{display:flex;gap:10px}.row button{flex:1}
#err{min-height:18px;color:#ff6b6b;font-size:13px}

#grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#grid div{background:#0d0d12;border-radius:12px;padding:14px 8px;display:flex;flex-direction:column;gap:4px}
#grid b{font-size:28px;color:#ff7a2a}
#grid span{font-size:12px;color:#99a}

.spinner{width:36px;height:36px;margin:8px auto 0;border-radius:50%;
  border:4px solid #ffffff22;border-top-color:#ff7a2a;animation:spin .9s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}

/* ---------- HUD ---------- */
#hud{position:fixed;inset:0;z-index:5;pointer-events:none}
#score{position:absolute;top:18px;left:50%;transform:translateX(-50%);padding:6px 22px;
  border-radius:999px;background:#000a;font-size:30px;font-weight:800;letter-spacing:3px}
#s0{color:#ff5a5a}#s1{color:#5a8cff}
#msg{position:absolute;top:90px;left:50%;transform:translateX(-50%);font-size:26px;font-weight:800;
  text-shadow:0 2px 8px #000;white-space:nowrap}

/* shot meter: fills bottom to top, top 10% = perfect window */
#meter{display:none;position:absolute;right:48px;top:50%;transform:translateY(-50%);
  width:20px;height:240px;border-radius:10px;background:#000a;border:2px solid #fff6;overflow:hidden}
#meter::after{content:"";position:absolute;left:0;right:0;top:0;height:10%;background:#3dff7a44;
  border-bottom:2px solid #3dff7a}
#fill{position:absolute;left:0;right:0;bottom:0;height:0;background:#3dff7a}

/* dribble-charges ring that follows the player on the floor */
#arc{display:none;position:absolute;width:56px;height:56px;transform:translate(-50%,-50%)}
#arc svg{width:100%;height:100%;transform:rotate(-90deg)}
#arc circle{fill:none;stroke-width:4}
#arc .bg{stroke:#ffffff30}
#arcf{stroke:#ff7a2a;stroke-linecap:round;stroke-dasharray:100 100}

#perfect{position:absolute;top:30%;left:50%;opacity:0;transform:translateX(-50%);
  font-size:56px;font-weight:900;letter-spacing:6px;color:#3dff7a;text-shadow:0 0 18px #3dff7a99,0 3px 10px #000}
#perfect.go{animation:pop .9s ease-out}
@keyframes pop{
  0%{opacity:0;transform:translate(-50%,10px) scale(.6)}
  20%{opacity:1;transform:translate(-50%,0) scale(1.15)}
  100%{opacity:0;transform:translate(-50%,-40px) scale(1)}}


/* ---------- Settings, pause menu, queue list, mouse hint ---------- */
.card.wide{width:min(94vw,560px)}
.tabs{display:flex;gap:8px}
.tabs button{flex:1;background:transparent;border:1px solid #ffffff2a;color:#ccd}
.tabs button.on{background:#d9611a;border-color:#d9611a;color:#fff}
#binds{display:flex;flex-direction:column;gap:6px;max-height:46vh;overflow:auto;padding-right:4px}
.bind{display:flex;align-items:center;gap:8px;font-size:14px;text-align:left}
.bind span{flex:1;color:#ccd}
.bind button.key{flex:0 0 120px;padding:8px 6px;font-size:13px;background:#0d0d12;border:1px solid #ffffff22;font-weight:600}
.bind button.key:hover{border-color:#ff7a2a88}
.bind button.key.on{border-color:#ff7a2a;color:#ff7a2a}
#pu{display:flex;flex-direction:column;gap:14px}
.opt{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:14px;color:#ccd;text-align:left}
.opt b{color:#ff7a2a;min-width:46px;text-align:right}
.opt input[type=range]{flex:1;padding:0;accent-color:#ff7a2a}
.opt.check{justify-content:flex-start}
.opt.check input{width:18px;height:18px;padding:0;accent-color:#ff7a2a}
#pause.screen{background:rgba(8,8,12,.74);z-index:12}
#qlist{list-style:none;margin:0;padding:0;max-height:160px;overflow:auto;display:flex;flex-direction:column;gap:4px}
#qlist li{background:#0d0d12;border-radius:8px;padding:8px 12px;font-size:14px;text-align:left}
#qlist li.me{border:1px solid #ff7a2a66;color:#ffb27a}
#lockhint{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:6;padding:8px 16px;border-radius:999px;background:#000b;font-size:14px;pointer-events:none}
#score small{font-size:14px;letter-spacing:0;font-weight:700;vertical-align:middle}

/* ---------- ADDITIONS: paste at the bottom of style.css ---------- */
#vig{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 52%,rgba(110,170,255,.38) 100%)}
.xpop{position:fixed;z-index:6;pointer-events:none;transform:translate(-50%,-50%);font:400 64px 'Bebas Neue',sans-serif;letter-spacing:4px;color:#4dff88;text-shadow:0 0 18px #4dff88,0 4px 0 #0a4a22;animation:xp 1.2s cubic-bezier(.2,1.4,.4,1) both}.xpop.o{color:#ff6a6a;text-shadow:0 0 18px #ff4a4a,0 4px 0 #4a0a0a}
@keyframes xp{0%{opacity:0;transform:translate(-50%,0) scale(.3)}25%{opacity:1;transform:translate(-50%,-30px) scale(1.2)}100%{opacity:0;transform:translate(-50%,-120px) scale(1)}}
#xstk{position:absolute;left:22px;top:70px;font:400 26px 'Bebas Neue',sans-serif;letter-spacing:3px;color:#ffd23a;background:#000a;padding:4px 14px;border-radius:999px;display:none}#xstk.fire{color:#fff;background:linear-gradient(90deg,#ff3a00,#ff9a00);box-shadow:0 0 18px #ff6a00;animation:xf .5s infinite alternate}@keyframes xf{to{transform:scale(1.07)}}
#xrad{position:absolute;right:16px;bottom:16px;width:132px;height:132px;border-radius:10px;opacity:.92}
