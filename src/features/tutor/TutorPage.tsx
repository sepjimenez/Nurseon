import { useState } from 'react';
import { History, Pencil, Plus, Send, Undo2 } from 'lucide-react';
import { Page, DailyLimit, StudyNotice } from '../../Components/common/Page';
import { HistoryItem } from '../../Components/common/HistoryItem';
import { Markdown } from '../../Components/common/Markdown';
import { Button, IconButton } from '../../Components/ui/Button';
import { Input, Textarea } from '../../Components/ui/Fields';
import { Dialog } from '../../Components/ui/Dialog';
import { Empty, Loading, Notice } from '../../Components/ui/Feedback';
import { useNurseonAIChat } from './useNurseonAIChat';
export default function TutorPage() {
  const chat = useNurseonAIChat(localStorage.getItem('user_uid') || '');
  const [history,setHistory] = useState(false);
  const disabled = chat.loading || chat.limitReached;
  return <Page title="Nurse tutor" description="Explore a concept. Ask why. Build on what you understand." eyebrow="Study / Discuss" actions={<><Button tone="secondary" onClick={() => setHistory(true)}><History/>Conversations</Button><Button onClick={chat.handleNewChat} disabled={chat.loading}><Plus/>New conversation</Button></>}>
    <div className="flex flex-wrap justify-between gap-3"><DailyLimit reached={chat.limitReached} message={chat.askLimit === null ? 'Checking availability…' : chat.getLimitDisplayMessage()}/></div>
    {chat.showUndoToast && <Notice success onClose={() => chat.setShowUndoToast(false)}>Conversation deleted. <Button tone="quiet" onClick={chat.handleUndoDelete}><Undo2/>Undo</Button></Notice>}
    <div className="tutor-conversation flex min-h-[60dvh] flex-col">
      <div className="min-h-72 flex-1 space-y-8 pb-8" role="log" aria-label="Conversation">
        {!chat.hasQueried && !chat.loading && <div className="py-10 sm:py-16"><p className="eyebrow">Begin with a question</p><h2 className="mt-4 font-display text-4xl sm:text-5xl">What would you like<br />to understand better?</h2><p className="mt-4 max-w-lg text-muted">Ask about a nursing concept or bring a question from your reading. Always check clinical information against your course references.</p><div className="mt-7 flex flex-wrap gap-2">{['Explain a concept from my reading','Help me understand a nursing rationale','Compare two clinical concepts'].map(prompt => <Button key={prompt} tone="secondary" disabled={disabled} onClick={() => chat.setUserInput(prompt)}>{prompt}</Button>)}</div></div>}
        {chat.messages.map((msg,i) => <article key={i} className={msg.role === 'user' ? 'ml-auto max-w-[90%] rounded-2xl bg-tint p-5' : 'tutor-message'}><p className="eyebrow mb-3">{msg.role === 'user' ? 'You' : 'Nurse tutor'}</p>{msg.role === 'user' ? <p className="whitespace-pre-wrap">{msg.parts}</p> : <Markdown>{msg.parts}</Markdown>}</article>)}
        {chat.loading && <Loading>Preparing a response…</Loading>}<div ref={chat.chatBottomRef}/>
      </div>
      <div className="sticky bottom-0 space-y-3 bg-panel pb-3 pt-3"><Notice>{chat.errorMessage}</Notice><form onSubmit={chat.handleSearchSubmit} className="rounded-xl border border-line bg-panel p-3"><Textarea aria-label="Question for Nurse tutor" rows={3} placeholder={chat.hasQueried ? 'Ask a follow-up question…' : 'Write your nursing question…'} value={chat.userInput} disabled={disabled} onChange={e => chat.setUserInput(e.target.value)}/><div className="mt-2 flex items-center justify-between gap-3"><span className="text-xs text-muted">{chat.limitReached ? 'Your current allowance has been used.' : 'Questions and responses are saved to your account.'}</span><Button type="submit" tone="accent" disabled={disabled || !chat.userInput.trim()}><Send/>Send</Button></div></form><StudyNotice/></div>
    </div>
    {history && <Dialog drawer title="Conversations" onClose={() => setHistory(false)}><div className="flex-1 overflow-auto p-2">{!chat.sortedSessions.length && <Empty>No conversations yet.</Empty>}{chat.sortedSessions.map(s => chat.editingSessionId===s.id ? <form key={s.id} className="space-y-2 p-3" onSubmit={e => chat.saveRenameSession(s.id,e)}><Input required aria-label="Conversation title" autoFocus value={chat.editTitle} onChange={e => chat.setEditTitle(e.target.value)}/><Button type="submit">Save title</Button></form> : <HistoryItem key={s.id} title={s.title} meta={s.date} pinned={s.pinned} active={s.id===chat.currentSessionId} disabled={chat.loading} onSelect={() => {chat.handleSelectSession(s.id);setHistory(false);}} onPin={() => chat.handleTogglePinSession(s.id,s.pinned)} onDelete={() => chat.handleDeleteSession(s.id)}><IconButton disabled={chat.loading} label={'Rename '+s.title} onClick={() => chat.handleRenameSession(s.id)}><Pencil/></IconButton></HistoryItem>)}</div></Dialog>}
  </Page>;
}
