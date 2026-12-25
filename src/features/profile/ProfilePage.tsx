import { useState } from 'react';
import { UserRound, Sun, ShieldCheck, LogOut } from 'lucide-react';
import { Page, Panel } from '../../Components/common/Page';
import { UnsavedChanges } from '../../Components/common/UnsavedChanges';
import { Button } from '../../Components/ui/Button';
import { Field, Input, PasswordField } from '../../Components/ui/Fields';
import { Loading, Notice } from '../../Components/ui/Feedback';
import { Dialog } from '../../Components/ui/Dialog';
import { useTheme } from '../../hooks/useTheme';
import { useProfile } from './useProfile';
const sections = [{name:'Personal information',icon:UserRound},{name:'Appearance',icon:Sun},{name:'Password & security',icon:ShieldCheck},{name:'Account management',icon:LogOut}];
export default function ProfilePage() {
  const p = useProfile();
  const theme = useTheme();
  const [section, setSection] = useState(sections[0].name);
  const [pending, setPending] = useState<(() => void) | null>(null);
  const confirm = p.deleteStep === 'confirm';
  const dirty = p.isEditing && (p.username !== p.user?.username || !!p.currentPassword || !!p.newPassword || !!p.confirmPassword);
  const discard = (action: () => void) => { if (dirty) setPending(() => action); else { p.handleCancel(); action(); } };
  if (p.loading) return <Page title="Your account"><Loading>Loading account information…</Loading></Page>;
  return <Page title="Your account" eyebrow="Account settings" description="Manage your identity, appearance, and account access.">
    <UnsavedChanges dirty={dirty} />
    <Notice onClose={() => p.setError('')}>{p.error}</Notice>
    <Notice success onClose={() => p.setSuccess('')}>{p.success}</Notice>
    <div className="learning-flow profile-flow">
      <aside className="context-toolbar">
        <div className="flex items-center gap-3"><div className="icon-box size-10 rounded-lg bg-tint text-accent"><span className="text-sm font-normal">{p.user?.username?.[0]?.toUpperCase() || '?'}</span></div><div className="min-w-0"><h2 className="text-base font-normal">{p.user?.username || 'Account unavailable'}</h2><p className="text-xs text-muted">{p.user?.email}{p.user?.created_at ? ` · Member since ${new Date(p.user.created_at).toLocaleDateString()}` : ''}</p></div></div>
        <nav aria-label="Account sections">{sections.map(({name,icon:Icon}) => <button key={name} className="rail-button" aria-pressed={section === name} onClick={() => discard(() => setSection(name))}><Icon className="size-3.5 shrink-0"/>{name}</button>)}</nav>
      </aside>
      <div className="max-w-3xl space-y-4">
        {section === 'Personal information' && <Panel><p className="eyebrow">Identity</p><h2 className="text-lg font-medium">Personal information</h2><p className="text-xs text-muted">Your username identifies your account in the workspace.</p>
          {p.isEditing ? <form className="space-y-4" onSubmit={p.handleUpdateProfile}><Field label="Username"><Input required pattern="[A-Za-z0-9_]{3,30}" minLength={3} maxLength={30} autoComplete="username" value={p.username} onChange={e => p.setUsername(e.target.value)} aria-describedby="username-help" /></Field><p id="username-help" className="text-[11px] text-muted">Use 3–30 letters, numbers, or underscores.</p><div className="save-bar"><span className="text-xs text-muted">{dirty ? 'Unsaved changes' : 'No changes'}</span><div className="flex gap-2"><Button disabled={p.saving} tone="secondary" onClick={() => discard(() => {})}>Cancel</Button><Button type="submit" disabled={p.saving || !dirty}>{p.saving ? 'Saving…' : 'Save changes'}</Button></div></div></form> : <><dl className="divide-y divide-line text-sm"><div className="py-2.5"><dt className="text-[11px] text-muted">Username</dt><dd className="mt-0.5 font-normal">{p.user?.username || 'Unavailable'}</dd></div><div className="py-2.5"><dt className="text-[11px] text-muted">Email address</dt><dd className="mt-0.5 font-normal">{p.user?.email || 'Unavailable'}</dd></div></dl><p className="text-xs text-muted">Contact support to change your email address.</p><Button disabled={!p.user} onClick={() => p.setIsEditing(true)}>Edit username</Button></>}
        </Panel>}
        {section === 'Appearance' && <Panel><p className="eyebrow">Make it yours</p><h2 className="text-lg font-medium">Display preference</h2><p className="text-xs text-muted">Choose a comfortable reading environment. Saved on this device.</p><div className="grid gap-3 sm:grid-cols-2">{[false,true].map(dark => <button key={String(dark)} className={'rounded-md border p-3 text-left transition-colors ' + (theme.darkMode === dark ? 'border-accent bg-tint/40' : 'border-line hover:bg-soft/60')} aria-pressed={theme.darkMode === dark} onClick={() => theme.setTheme(dark)}><span aria-hidden className={'mb-2.5 block h-16 rounded border border-line p-2 ' + (dark ? 'bg-[#192824]' : 'bg-[#f6f5f0]')}><span className="mb-1.5 block h-1.5 w-1/3 rounded bg-[#91b5a3]"/><span className="block h-7 rounded bg-[#91b5a3]/20"/></span><span className="text-xs font-medium">{dark ? 'Dark' : 'Light'} appearance</span><span className="block text-[11px] text-muted">{theme.darkMode === dark ? 'Selected' : 'Select appearance'}</span></button>)}</div></Panel>}
        {section === 'Password & security' && <Panel><p className="eyebrow">Account access</p><h2 className="text-lg font-medium">Password & security</h2><p className="text-xs text-muted">Changing your password requires your current password. If you signed in using Google and have no password, continue managing that sign-in through Google.</p>{!p.isEditing ? <Button disabled={!p.user} onClick={() => { p.setIsEditing(true); p.setShowPasswordFields(true); }}>Change password</Button> : <form className="space-y-3" onSubmit={p.handleUpdateProfile}><PasswordField required label="Current password" autoComplete="current-password" value={p.currentPassword} onChange={e => p.setCurrentPassword(e.target.value)} /><PasswordField required minLength={6} label="New password (at least 6 characters)" autoComplete="new-password" value={p.newPassword} onChange={e => p.setNewPassword(e.target.value)} /><PasswordField required label="Confirm new password" autoComplete="new-password" value={p.confirmPassword} onChange={e => p.setConfirmPassword(e.target.value)} /><div className="save-bar"><span className="text-xs text-muted">Verify before saving</span><div className="flex gap-2"><Button tone="secondary" disabled={p.saving} onClick={() => discard(() => {})}>Cancel</Button><Button type="submit" disabled={p.saving}>{p.saving ? 'Updating…' : 'Update password'}</Button></div></div></form>}</Panel>}
        {section === 'Account management' && <><Panel><h2 className="text-lg font-medium">Sign out</h2><p className="text-xs text-muted">End your session on this device. Your saved account records remain available when you return.</p><Button tone="secondary" onClick={p.handleLogout}>Sign out of Nurseon</Button></Panel><section className="space-y-3 border-t border-line pt-4"><p className="eyebrow text-danger">Permanent action</p><h2 className="text-base font-medium">Delete account</h2><p className="text-xs text-muted">This permanently removes your account data and preferences. You will be asked to confirm and verify your password.</p><Button tone="danger" disabled={!p.user} onClick={p.openDeleteModal}>Delete account</Button></section></>}
      </div>
    </div>
    {pending && <Dialog title="Discard your changes?" onClose={() => setPending(null)}><p className="mb-5">These edits have not been saved.</p><div className="flex justify-end gap-2"><Button tone="secondary" onClick={() => setPending(null)}>Keep editing</Button><Button tone="danger" onClick={() => { p.handleCancel(); pending(); setPending(null); }}>Discard changes</Button></div></Dialog>}
        {p.showDeleteModal && (
          <Dialog title="Delete account?" onClose={p.closeDeleteModal}>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                if (confirm) {
                  e.preventDefault();
                  p.handleDeleteConfirmation();
                } else void p.handleDeleteAccount(e);
              }}
            >
              <p>This action permanently removes all saved data.</p>
              {confirm ? (
                <Field label="Type DELETE to confirm">
                  <Input
                    required
                    autoComplete="off"
                    value={p.deleteConfirmationText}
                    onChange={(e) => {
                      p.setDeleteConfirmationText(e.target.value);
                      p.setDeleteError('');
                    }}
                  />
                </Field>
              ) : (
                <PasswordField
                  label="Verify your password"
                  autoComplete="current-password"
                  value={p.deletePassword}
                  onChange={(e) => {
                    p.setDeletePassword(e.target.value);
                    p.setDeleteError('');
                  }}
                />
              )}
              <Notice>{p.deleteError}</Notice>
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  tone="secondary"
                  disabled={p.deleting}
                  onClick={() => (confirm ? p.closeDeleteModal() : p.setDeleteStep('confirm'))}
                >
                  {confirm ? 'Cancel' : 'Back'}
                </Button>
                <Button
                  type="submit"
                  tone="danger"
                  disabled={
                    confirm ? p.deleteConfirmationText !== 'DELETE' : p.deleting || !p.deletePassword
                  }
                >
                  {confirm ? 'Continue' : p.deleting ? 'Deleting…' : 'Delete account'}
                </Button>
              </div>
            </form>
          </Dialog>
        )}

</Page>;
}
