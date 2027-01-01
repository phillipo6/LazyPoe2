/** A single in-flight refresh. The same answer again isn't applied: nothing to draw. Disposal prevents late data and timer resurrection. */
export function noteRefresh<T>(read:()=>Promise<T>, apply:(value:T|undefined)=>void, delay=100) {
  let disposed=false;
  let shown:string|undefined;
  let timer:ReturnType<typeof setTimeout>|undefined;
  async function refresh(){
    try {const value=await read();const text=JSON.stringify(value);if(!disposed&&text!==shown){shown=text;apply(value);}}
    catch {if(!disposed){shown=undefined;apply(undefined);}}
    finally {if(!disposed)timer=setTimeout(refresh,delay);}
  }
  void refresh();
  return ()=>{disposed=true;clearTimeout(timer);};
}
