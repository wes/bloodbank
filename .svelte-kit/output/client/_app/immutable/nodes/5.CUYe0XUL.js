import{A as e,B as t,C,D,E,F,G,K,L,O,R,S,a,b,d,g,j,k,l,q,r,u,v,w,z}from"../chunks/Ds9lJnta.js";import{t as T}from"../chunks/B94byzkG.js";var i=b(`<button> </button>`),p=b(`<div class="status bad svelte-j6hxly"> </div>`),m=b(`<pre class="stream svelte-j6hxly"> </pre>`),_=b(`<pre class="stream stderr svelte-j6hxly"> </pre>`),A=b(`<pre class="stream dim svelte-j6hxly">(no output)</pre>`),h=b(`<div><!> </div> <!> <!> <!>`,1),M=b(`<div class="status dim svelte-j6hxly">output appears here — hit run</div>`),N=b(`<!> <div class="results"><div class="wrap"><h1>Playground</h1> <p class="lede">runs real <code>blood run</code> on the server, sandboxed by blood itself — <span class="stamp">caps: [.Stdio, .Clock, .Random]</span> — anything more is refused at
			check time.</p> <div class="play-bar svelte-j6hxly"><div class="examples svelte-j6hxly"></div> <button class="run svelte-j6hxly"> </button> <span class="hint svelte-j6hxly">⌘⏎</span></div> <div class="play-grid svelte-j6hxly"><textarea class="editor svelte-j6hxly" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Blood source code"></textarea> <div><!></div></div></div></div>`,1);function P(C){let b={fizzbuzz:{label:`fizzbuzz`,code:`namespace play

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    let out = std.bytes.Bytes.with_capacity(256)
    for i in 1..=15 {
        if i % 15 == 0 {
            out.push_str("fizzbuzz")
        } else if i % 3 == 0 {
            out.push_str("fizz")
        } else if i % 5 == 0 {
            out.push_str("buzz")
        } else {
            out.push_u64(i)
        }
        out.push_str("\\n")
    }
    std.sys.Stdio.write_out(out)?
}
`},shapes:{label:`structs + match`,code:`namespace play

@derive(Copy)
pub struct Point { x: i64, y: i64 }

@derive(Copy)
pub enum Shape { Dot, Line { a: Point, b: Point } }

pub fn area(s: Shape) -> i64 {
    match s {
        Shape.Line { a, b } => (b.x - a.x) * (b.y - a.y),
        Shape.Dot => 0,
    }
}

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    let s = Shape.Line { a: Point { x: 1, y: 2 }, b: Point { x: 5, y: 6 } }
    let out = std.bytes.Bytes.with_capacity(64)
    out.push_str("area = ")
    out.push_i64(area(s))
    out.push_str("\\n")
    std.sys.Stdio.write_out(out)?
}
`},sandbox:{label:`try the sandbox`,code:`namespace play

// The playground grants caps: [.Stdio, .Clock, .Random] only.
// Blood's compiler enforces this: asking for the filesystem
// is refused at CHECK time, before anything runs. Try it.

pub fn main() needs { std.sys.Stdio, std.sys.Fs } fails { std.sys.IoError } {
    let secrets = std.sys.Fs.read_text("/etc/passwd")?
    std.sys.Stdio.write_out(secrets)?
}
`}},P=z(e(b.fizzbuzz.code)),f=z(`fizzbuzz`),I=z(!1),c=z(null),x=z(null);async function n(){if(!j(I)){R(I,!0),R(x,null),R(c,null);try{let e=await fetch(`/api/run`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({code:j(P)})}),t=await e.json();e.ok?R(c,t,!0):R(x,t.error??`error ${e.status}`,!0)}catch{R(x,`network error`)}finally{R(I,!1)}}}var B=N(),V=D(B);T(V,{title:`playground · bloodbank`,description:`Run Blood code in your browser — real blood run on the server, sandboxed by Blood's own capability system.`,url:`https://bloodbank.sh/playground`});var H=k(V,2),U=E(H),W=k(E(U),4),o=E(W);l(o,21,()=>Object.entries(b),([e,t])=>e,(e,C)=>{let D=t(()=>G(j(C),2)),E=()=>j(D)[0];var F=i(),K=O(F,!0);L(()=>{a(F,1,u([`ex`,{active:j(f)===E()}]),`svelte-j6hxly`),g(K,j(D)[1].label)}),w(`click`,F,()=>function(e){R(f,e,!0),R(P,b[e].code,!0),R(c,null),R(x,null)}(E())),v(e,F)}),q(o);var s=k(o,2),y=O(s,!0);K(2),q(W);var J=k(W,2),Y=E(J);F(Y);var X=k(Y,2),Z=E(X),Q=e=>{var t=p(),C=O(t,!0);L(()=>g(C,j(x))),v(e,t)},$=e=>{var t=h(),C=D(t),F=E(C),G=e=>{var t=S(`timed out after 10s`);v(e,t)},K=e=>{var t=S();L(()=>g(t,`exit ${j(c).exitCode??``}`)),v(e,t)};d(F,e=>{j(c).timedOut?e(G):e(K,-1)});var R=k(F);q(C);var b=k(C,2),l=e=>{var t=m(),C=O(t,!0);L(()=>g(C,j(c).stdout)),v(e,t)};d(b,e=>{j(c).stdout&&e(l)});var r=k(b,2),w=e=>{var t=_(),C=O(t,!0);L(()=>g(C,j(c).stderr)),v(e,t)};d(r,e=>{j(c).stderr&&e(w)});var z=k(r,2),T=e=>{var t=A();v(e,t)};d(z,e=>{!j(c).stdout&&!j(c).stderr&&e(T)}),L(()=>{a(C,1,u([`status`,j(c).ok?`good`:`bad`]),`svelte-j6hxly`),g(R,` · ${j(c).ms??``} ms`)}),v(e,t)},ee=e=>{var t=M();v(e,t)};d(Z,e=>{j(x)?e(Q):j(c)?e($,1):e(ee,-1)}),q(X),q(J),q(U),q(H),L(()=>{s.disabled=j(I),g(y,j(I)?`running…`:`run ▸`),a(X,1,u([`output`,{err:j(c)!==null&&!j(c).ok}]),`svelte-j6hxly`)}),w(`click`,s,n),w(`keydown`,Y,function(e){if((e.metaKey||e.ctrlKey)&&e.key===`Enter`)e.preventDefault(),n();else if(e.key===`Tab`){e.preventDefault();let t=e.currentTarget,{selectionStart:C,selectionEnd:D}=t;R(P,j(P).slice(0,C)+`    `+j(P).slice(D)),requestAnimationFrame(()=>t.setSelectionRange(C+4,C+4))}}),r(Y,()=>j(P),e=>R(P,e)),v(C,B)}C([`click`,`keydown`]);export{P as component};