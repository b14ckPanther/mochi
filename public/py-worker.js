/* Python runner: Pyodide in a worker, so slow code can be killed. */

importScripts('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js');
let py=null;
const HARNESS=`
import json, time, copy, random, traceback
def __run(user_code, ref_code, fname, samples, gen_src, seed, only_samples):
    u={}
    try:
        exec(user_code, u)
    except Exception:
        return json.dumps({"error": traceback.format_exc(limit=0)})
    if fname not in u:
        return json.dumps({"error": "I can't find a function called " + fname + "(). Keep the name exactly as given."})
    ref={}; exec(ref_code, ref)
    tests=[eval(s) for s in samples]
    ns=len(tests)
    if not only_samples:
        g={}; exec(gen_src, g); tests += g["gen"](random.Random(seed))
    out=[]
    for i,args in enumerate(tests):
        exp=ref[fname](*copy.deepcopy(args))
        t0=time.perf_counter()
        try:
            got=u[fname](*copy.deepcopy(args))
            err=None
        except Exception:
            got=None; err=traceback.format_exc(limit=-1)
        ms=(time.perf_counter()-t0)*1000
        big=len(repr(args))>2000
        out.append({"i":i,"sample":i<ns,"ok":err is None and got==exp,"ms":round(ms,1),"err":err,
            "input":repr(args)[:400] if i<ns else ("large input" if big else repr(args)[:300]),
            "exp":repr(exp)[:300],"got":repr(got)[:300],"big":big})
    return json.dumps(out)
`;
const CASES=`
import json, copy, random
def __jz(v):
    if isinstance(v, (list, tuple)): return [__jz(x) for x in v]
    if isinstance(v, (set, frozenset)): return sorted(__jz(x) for x in v)
    if isinstance(v, dict): return {str(k): __jz(x) for k, x in v.items()}
    return v
def __cases(ref_code, fname, samples, gen_src, seed, only_samples):
    ref={}; exec(ref_code, ref)
    tests=[eval(s) for s in samples]
    ns=len(tests)
    if not only_samples:
        g={}; exec(gen_src, g); tests += g["gen"](random.Random(seed))
    out=[]
    for i,args in enumerate(tests):
        exp=ref[fname](*copy.deepcopy(args))
        big=len(repr(args))>2000
        out.append({"args":__jz(list(args)),"exp":__jz(exp),"sample":i<ns,"big":big,
            "input":repr(args)[:400] if i<ns else ("large input" if big else repr(args)[:300]),"expRepr":repr(exp)[:300]})
    return json.dumps(out)
`;
const EXEC=`
def __exec(code):
    import io, contextlib, traceback
    buf=io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            exec(code, {"__name__":"__main__"})
    except Exception:
        buf.write(traceback.format_exc(limit=-1))
    return buf.getvalue() or "(no output. Use print() to see results.)"
`;
const TRACE_SRC=`
import sys, json, copy
def __trace(user_code, fname, args_src):
    g={}
    try:
        exec(compile(user_code,'<user>','exec'), g)
    except Exception as e:
        return json.dumps({"err":"Your code has an error: "+repr(e),"steps":[]})
    if fname not in g:
        return json.dumps({"err":"I can't find "+fname+"() in your code.","steps":[]})
    args=eval(args_src)
    steps=[]
    class Stop(Exception): pass
    def tr(frame, event, arg):
        if frame.f_code.co_filename!='<user>':
            return None
        if event in ('line','return'):
            loc={}
            for k,v in frame.f_locals.items():
                if k.startswith('__'): continue
                try: loc[k]=repr(v)[:70]
                except Exception: loc[k]='?'
            steps.append({"line":frame.f_lineno,"ev":event,"vars":loc,"ret":(repr(arg)[:120] if event=='return' else None),"fn":frame.f_code.co_name})
            if len(steps)>=300: raise Stop()
        return tr
    res=None; err=None
    sys.settrace(tr)
    try:
        res=g[fname](*copy.deepcopy(args))
    except Stop:
        err="Stopped after 300 steps so it stays readable."
    except Exception as e:
        err="Your code raised: "+repr(e)
    finally:
        sys.settrace(None)
    return json.dumps({"steps":steps,"result":repr(res)[:200],"err":err})
`;
async function boot(){ if(!py){ py=await loadPyodide(); py.runPython(HARNESS); py.runPython(CASES); py.runPython(EXEC); py.runPython(TRACE_SRC);} }
onmessage=async e=>{
  try{ await boot(); if(e.data.ping){postMessage({ready:true});return;}
    if(e.data.exec!==undefined){postMessage({out:py.globals.get('__exec')(e.data.exec)});return;}
    if(e.data.cases){const c=e.data.cases;postMessage({cases:JSON.parse(py.globals.get('__cases')(c.ref,c.fname,py.toPy(c.samples),c.gen,c.seed,c.only))});return;}
    if(e.data.trace){const x=e.data.trace;postMessage({trace:JSON.parse(py.globals.get('__trace')(x.code,x.fname,x.args))});return;}
    const d=e.data; const f=py.globals.get('__run');
    const r=f(d.code,d.ref,d.fname,py.toPy(d.samples),d.gen,d.seed,d.only);
    postMessage({result:JSON.parse(r)});
  }catch(err){ postMessage({result:{error:String(err)}}); }
};