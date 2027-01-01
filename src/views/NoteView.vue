<!-- Lucide icons: ISC / Feather MIT; see public/lucide-LICENSE.txt. -->
<script setup lang="ts">
import AppIcon from "../components/AppIcon.vue";
import { onMounted, onUnmounted, ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { noteRefresh } from "../note-refresh";
import { cursorPoint } from "../cursor-point";
import { pageScale } from "../page-scale";
import { DRAG_THRESHOLD, dragStep, type NoteDrag } from "../note-drag";
import { NOTE_EDGES, resizeStep, type NoteEdge, type NoteResize } from "../note-resize";
import { applyLanguage, t, type LanguageSetting } from "../i18n";
import type { NoteDetails } from "../note-details";
import { priorityIcons, screenTitle } from "../note-details";
const note = ref<{text:string;details:NoteDetails;unlocked:boolean;language?:LanguageSetting}>();
let stop:(()=>void)|undefined;
onMounted(()=>{document.documentElement.style.background='transparent';document.documentElement.classList.add('note');stop=noteRefresh(()=>invoke<typeof note.value>("read_note"),value=>{note.value=value;if(value?.language)applyLanguage(value.language);});});
onUnmounted(()=>stop?.());
// The window follows the pointer while dragging (one native move per frame, nothing saved), then
// the dropped place is saved once. The window is never rebuilt for a move, and a click without
// movement sends nothing at all.
let drag:NoteDrag|undefined;
let frame=0;
// The scale at the press, kept for the whole gesture, and where the mouse was then once Windows said it.
let scale=1;
let pressed:Promise<void>=Promise.resolve();
let pressAt={x:0,y:0};
function press(gesture:{x:number;y:number},e:PointerEvent){
 pressAt={x:e.screenX,y:e.screenY};
 pressed=cursorPoint(e,scale).then(at=>{gesture.x=at.x;gesture.y=at.y;});
}
async function moveTo(e:PointerEvent, done:boolean){
 const now=drag;
 if(!now)return;
 await pressed;
 const at=await cursorPoint(e,scale);
 // Dropped meanwhile: only the drop itself still counts.
 if(!done && drag!==now)return;
 const step=dragStep(now,at.x,at.y,scale);
 if(!step)return;
 return invoke("move_note",{...step,done}).catch(()=>{});
}
function down(e:PointerEvent){if(!note.value?.unlocked || e.button!==0)return;scale=pageScale();drag={x:0,y:0,left:note.value.details.appearance.x,top:note.value.details.appearance.y};press(drag,e);(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);}
let latest:PointerEvent|undefined;
function move(e:PointerEvent){if(!drag)return;latest=e;if(frame)return;frame=requestAnimationFrame(()=>{frame=0;if(latest)void moveTo(latest,false);});}
// The × takes this note off the screen only (shown again from Notepad); its own pointer events
// stop here so pressing it never starts a drag.
// Double-click on an unlocked note opens it in Notepad; a press that became a drag never counts.
let dragged=false;
function openInNotepad(){if(note.value?.unlocked && !dragged)void invoke("edit_note").catch(()=>{});}
function close(){if(note.value?.unlocked)void invoke("hide_note").catch(()=>{});}
async function up(e:PointerEvent){cancelAnimationFrame(frame);frame=0;const done=moveTo(e,true);dragged=drag?.moved===true||Math.hypot(e.screenX-pressAt.x,e.screenY-pressAt.y)>=DRAG_THRESHOLD;drag=undefined;await done;}
// Resizing from an edge or corner (unlocked only): the window follows the pointer, one native
// resize per frame and nothing saved, then the new place and size are saved once. The handles keep
// their pointer events to themselves, so a resize is never a drag nor a double-click to edit.
let resize:NoteResize|undefined;
let resizeFrame=0;
let latestResize:PointerEvent|undefined;
async function resizeTo(e:PointerEvent, done:boolean){
 const now=resize;
 if(!now)return;
 await pressed;
 const at=await cursorPoint(e,scale);
 if(!done && resize!==now)return;
 const step=resizeStep(now,at.x,at.y,scale);
 if(!step)return;
 return invoke("resize_note",{...step,done}).catch(()=>{});
}
function startResize(edge:NoteEdge,e:PointerEvent){
 if(!note.value?.unlocked || e.button!==0)return;
 const a=note.value.details.appearance;
 scale=pageScale();
 resize={edge,x:0,y:0,left:a.x,top:a.y,width:Math.round(window.innerWidth*scale),height:Math.round(window.innerHeight*scale)};
 press(resize,e);
 (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
}
function resizing(e:PointerEvent){if(!resize)return;latestResize=e;if(resizeFrame)return;resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;if(latestResize)void resizeTo(latestResize,false);});}
async function endResize(e:PointerEvent){cancelAnimationFrame(resizeFrame);resizeFrame=0;const done=resizeTo(e,true);resize=undefined;await done;}
</script>
<template>
 <section v-if="note" :class="{editable:note.unlocked}" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @dblclick="openInNotepad" :style="{fontFamily:note.details.appearance.font,fontSize:note.details.appearance.size+'px',color:note.details.appearance.color,background:`rgba(20,17,14,${note.details.appearance.background})`}">
  <button v-if="note.unlocked" type="button" class="close" :title="t('Hide from screen (stays in Notepad)')" :aria-label="t('Hide from screen (stays in Notepad)')" @pointerdown.stop @pointerup.stop @click.stop="close" @dblclick.stop><AppIcon name="x" style="width:16px;height:16px" /></button>
  <small :class="{hidden:!note.unlocked}" :aria-hidden="!note.unlocked">{{t("Drag to move · Edit in Notepad")}}</small>
  <template v-if="note.unlocked">
   <div v-for="edge in NOTE_EDGES" :key="edge" :class="['resize', edge]" :title="edge==='se' ? t('Drag the edges or this corner to resize') : undefined" @pointerdown.stop="startResize(edge,$event)" @pointermove.stop="resizing" @pointerup.stop="endResize" @pointercancel.stop="endResize" @dblclick.stop></div>
   <span class="grip" aria-hidden="true"></span>
  </template>
  <header v-if="screenTitle(note.details)">{{screenTitle(note.details)}}</header>
  <div v-if="note.details.mode==='text'" class="text">{{note.text}}</div>
  <ul v-else><li v-for="(line,i) in note.details.lines" :key="i"><span>{{note.details.mode==='tasks' ? (line.checked?'☑':'☐'):'•'}}</span><span role="img" :aria-label="t(line.priority==='low'?'Low':line.priority==='normal'?'Normal':'High')" v-if="line.priority!=='none'">{{priorityIcons[line.priority]}}</span><span :class="{done:note.details.mode==='tasks'&&line.checked}">{{line.text}}</span></li></ul>
 </section>
</template>
<style>
/* Text larger than the note (Windows' text size): it scrolls, without a bar over the resize edges. */
html.note{scrollbar-width:none;}html.note::-webkit-scrollbar{display:none;}
</style>
<style scoped>
section{position:relative;box-sizing:border-box;min-height:100vh;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere;user-select:none;pointer-events:none;}section.editable{pointer-events:auto;cursor:move;outline:1px solid var(--accent);outline-offset:-1px;}small{display:block;font:12px var(--font);color:var(--accent);margin-bottom:8px;}ul{list-style:none;margin:0;padding:0;}li{display:flex;gap:.4em;align-items:baseline;}.done{text-decoration:line-through;}.text{white-space:pre-wrap;}.close{position:absolute;top:4px;right:4px;width:22px;height:22px;padding:0;display:flex;align-items:center;justify-content:center;color:var(--text);background:var(--disc);box-shadow:inset 0 0 0 1px var(--line2);border-radius:50%;cursor:pointer;}.close:hover:not(:disabled){background:var(--close);}small{padding-right:26px;}small.hidden{visibility:hidden;pointer-events:none;}.close{z-index:3;}.resize{position:fixed;z-index:2;}.n,.s{left:10px;right:10px;height:6px;cursor:ns-resize;}.e,.w{top:10px;bottom:10px;width:6px;cursor:ew-resize;}.n{top:0;}.s{bottom:0;}.e{right:0;}.w{left:0;}.ne,.nw,.se,.sw{width:12px;height:12px;}.ne{top:0;right:0;cursor:nesw-resize;}.sw{bottom:0;left:0;cursor:nesw-resize;}.nw{top:0;left:0;cursor:nwse-resize;}.se{bottom:0;right:0;cursor:nwse-resize;}.grip{position:fixed;right:3px;bottom:3px;width:8px;height:8px;border-right:2px solid var(--accent);border-bottom:2px solid var(--accent);opacity:.7;pointer-events:none;}header{font-weight:700;font-size:1.1em;white-space:normal;padding-bottom:.25em;margin-bottom:.4em;border-bottom:1px solid currentColor;}
</style>
