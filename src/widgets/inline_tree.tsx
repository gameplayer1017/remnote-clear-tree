import React,{useEffect,useRef,useState} from 'react';
import {renderWidget,usePlugin,WidgetLocation,RemEvent} from '@remnote/plugin-sdk';
import {jumpToMatchingSection} from '../jump';
import {InlineTree} from '../InlineTree';
import {loadTree} from '../load-tree';
import {TreeNode} from '../model';
import {readableText} from '../rich-text';
import {childIds} from '../rem-children';
import {INLINE_VIEW_MESSAGE} from '../inline-state';
function InlineWidget(){
 const plugin=usePlugin(),alive=useRef(true),request=useRef(0);
 const[rootId,setRootId]=useState(''),[data,setData]=useState<{root:TreeNode;warnings:string[]}>(),[error,setError]=useState('');
 const jumping=useRef(false);
 async function jump(id:string){
  if(jumping.current || !data)return;
  jumping.current=true;
  try {
   await jumpToMatchingSection(plugin,new Set([data.root.id]),{id,rootId:data.root.id});
  } finally { jumping.current=false; }
 }
 const idRef=useRef('');
 const updateView=(id:string,action:'show'|'restore')=>plugin.messaging.broadcast({type:INLINE_VIEW_MESSAGE,id,action});
 function restore(){if(idRef.current)void updateView(idRef.current,'restore');}
 async function refresh(){
  const ticket=++request.current;
  try{
   const context=await plugin.widget.getWidgetContext<WidgetLocation.UnderRemEditor>();
   const id=context.remId;idRef.current=id;if(alive.current)setRootId(id);
   let fallbackCount=0;
   const result=await loadTree({read:async rid=>{
    const rem=await plugin.rem.findOne(rid);if(!rem)return;
    const front=await readableText(rem.text,v=>plugin.richText.toString(v));
    const rear=await readableText(rem.backText,v=>plugin.richText.toString(v));
    if(front.fallback||rear.fallback)fallbackCount++;
    const title=front.text,back=rear.text;
    return{title:back?`${title}\n→ ${back}`:title,children:await childIds(rem)};
   }},id);
   if(fallbackCount)result.warnings.push(`${fallbackCount}개 항목의 특수 서식을 일반 텍스트로 표시했습니다.`);
   if(alive.current&&ticket===request.current){setData(result);setError('');}
  }catch(e){
   if(alive.current&&ticket===request.current){setData(undefined);setError(e instanceof Error?e.message:'불러오지 못했습니다.');}
  }
 }
 // Keep the real list visible until the replacement has mounted successfully.
 useEffect(()=>{
  if(!data||!rootId)return;
  void updateView(rootId,'show');
 },[!!data,rootId]);
 useEffect(()=>{alive.current=true;refresh();return()=>{alive.current=false;request.current++;};},[]);
 // Observe only changes in the loaded branch; debounce edits and cancel listeners on unmount.
 useEffect(()=>{if(!data)return;let timer:ReturnType<typeof setTimeout>|undefined;
  const ids:string[]=[];const walk=(n:TreeNode)=>{ids.push(n.id);n.children.forEach(walk);};walk(data.root);
  const changed=()=>{if(timer)clearTimeout(timer);timer=setTimeout(refresh,350);};
  ids.forEach(id=>plugin.event.addListener(RemEvent.RemChanged,id,changed));
  return()=>{if(timer)clearTimeout(timer);ids.forEach(id=>plugin.event.removeListener(RemEvent.RemChanged,id,changed));};
 },[data?.root]);
 if(error)return <div className="cti-message" role="alert">{error}<button onClick={restore}>일반 노트로 복구</button><button onClick={refresh}>다시 시도</button></div>;
 if(!data)return <div className="cti-message">트리를 불러오는 중…<button onClick={restore}>취소</button></div>;
 return <>
  <button type="button" className="cti-restore" aria-label="Restore outline" title="일반 목록으로 돌아가기" onClick={restore}>×</button>
  <InlineTree onJump={jump} root={data.root} warnings={data.warnings}/>
 </>;
}
renderWidget(InlineWidget);
