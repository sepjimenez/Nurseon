import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../supabase';

interface Member {
  id: string;
  username: string;
  avatar_url: string | null;
  you?: boolean;
}

const MAX_AVATARS = 5;

const mockMembers: Member[] = [
  { id: 'mock-1', username: 'Maria C.', avatar_url: null },
  { id: 'mock-2', username: 'Alonzo R.', avatar_url: null },
  { id: 'mock-3', username: 'Rhea M.', avatar_url: null },
  { id: 'mock-4', username: 'Samuel D.', avatar_url: null },
];

const initials = (name: string) =>
  name
    .split(/[\s_.-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'N';

const palette = ['#e5a1b7', '#eab393', '#9bb1d4', '#9bc9bc', '#b8a5ce', '#e2c38f'];

function Avatar({ member, index }: { member: Member; index: number }) {
  const [broken, setBroken] = useState(false);
  const showImage = Boolean(member.avatar_url) && !broken;
  return (
    <span
      className="community-avatar"
      style={{ background: palette[index % palette.length], zIndex: MAX_AVATARS - index }}
      title={member.you ? `${member.username} (you)` : member.username}
    >
      {showImage ? (
        <img
          src={member.avatar_url!}
          alt={member.username}
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
        />
      ) : (
        <span aria-hidden="true">{initials(member.username)}</span>
      )}
    </span>
  );
}

export function CommunityAvatars() {
  const [members, setMembers] = useState<Member[]>([]);
  const [count, setCount] = useState(0);

  const load = useCallback(async () => {
    const results: Member[] = [];
    const [{ data: community, error: communityError }, { count: communityCount }] = await Promise.all([
      supabase
        .from('community_members')
        .select('id, username, avatar_url')
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('community_members')
        .select('id', { count: 'exact', head: true }),
    ]);

    let total = communityError ? 0 : (communityCount ?? 0);
    if (!communityError && Array.isArray(community)) {
      results.push(...community.filter((m): m is Member => Boolean(m?.id && m?.username)));
    }

    // RLS allows a signed-in user to read their own profile even before the
    // public community migration is applied.
    const { data: authData } = await supabase.auth.getUser();
    const uid = authData.user?.id;
    if (uid) {
      const { data: own, error: ownError } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .eq('id', uid)
        .maybeSingle();
      if (!ownError && own?.username) {
        if (!results.some((m) => m.id === uid)) {
          results.unshift({ ...own, you: true });
          total += 1;
        } else {
          const existing = results.find((m) => m.id === uid);
          if (existing) existing.you = true;
        }
      }
    }

    setMembers(results);
    setCount(Math.max(total, results.length));
  }, []);

  useEffect(() => {
    void load();

    const channel = supabase
      .channel('community-members')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_members' }, () => {
        void load();
      })
      .subscribe();

    const { data: authSub } = supabase.auth.onAuthStateChange(() => {
      void load();
    });

    const onFocus = () => void load();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    const timer = window.setInterval(onFocus, 30_000);

    return () => {
      void supabase.removeChannel(channel);
      authSub.subscription.unsubscribe();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
      window.clearInterval(timer);
    };
  }, [load]);

  const real = members.slice(0, MAX_AVATARS);
  const shown: Member[] = [...real];
  for (const mock of mockMembers) {
    if (shown.length >= (real.length > 0 ? MAX_AVATARS : 4)) break;
    shown.push(mock);
  }
  const overflow = Math.max(0, members.length - shown.length);

  return (
    <div className="community-pill">
      <div className="community-avatars" aria-label="Students who signed up">
        {shown.map((member, index) => (
          <Avatar key={member.id} member={member} index={index} />
        ))}
        {overflow > 0 && <span className="community-overflow">+{overflow}</span>}
      </div>
      <p className="community-caption">
        {count > 0
          ? `Join ${count} ${count === 1 ? 'student' : 'students'} who signed up`
          : 'Join students who signed up'}
      </p>
    </div>
  );
}
