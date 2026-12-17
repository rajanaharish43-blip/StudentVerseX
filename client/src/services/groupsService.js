import { supabase } from '../lib/supabase';

function assertClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listStudyGroups(userId) {
  assertClient();
  const { data: groups, error } = await supabase
    .from('study_groups')
    .select('*, group_members(user_id, role)')
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (groups || []).map((g) => {
    const members = g.group_members || [];
    const membership = members.find((m) => m.user_id === userId);
    return {
      ...g,
      memberCount: members.length,
      isMember: Boolean(membership),
      userRole: membership?.role || null,
    };
  });
}

export async function createStudyGroup(userId, payload) {
  assertClient();
  const { data, error } = await supabase
    .from('study_groups')
    .insert({
      name: payload.name.trim(),
      subject: (payload.subject || 'General').trim(),
      description: (payload.description || '').trim(),
      created_by: userId,
      max_members: Number(payload.max_members) || 50,
      is_public: payload.is_public !== false,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function joinStudyGroup(userId, groupId) {
  assertClient();
  const { error } = await supabase.from('group_members').insert({
    group_id: groupId,
    user_id: userId,
    role: 'member',
  });
  if (error) throw error;
}

export async function leaveStudyGroup(userId, groupId) {
  assertClient();
  const { error } = await supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function deleteStudyGroup(groupId) {
  assertClient();
  const { error } = await supabase.from('study_groups').delete().eq('id', groupId);
  if (error) throw error;
}

export async function getGroupDetails(groupId) {
  assertClient();
  const [{ data: members, error: membersErr }, { data: resources, error: resErr }] =
    await Promise.all([
      supabase
        .from('group_members')
        .select('id, user_id, role, joined_at')
        .eq('group_id', groupId)
        .order('joined_at', { ascending: true }),
      supabase
        .from('group_resources')
        .select('*')
        .eq('group_id', groupId)
        .order('created_at', { ascending: false }),
    ]);

  if (membersErr) throw membersErr;
  if (resErr) throw resErr;

  const userIds = Array.from(
    new Set([
      ...(members || []).map((m) => m.user_id),
      ...(resources || []).map((r) => r.shared_by),
    ].filter(Boolean))
  );

  const profileMap = new Map();
  if (userIds.length > 0) {
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('id, full_name, university, avatar_url')
      .in('id', userIds);

    for (const p of profilesData || []) {
      profileMap.set(p.id, p);
    }
  }

  return {
    members: (members || []).map((m) => ({
      ...m,
      profiles: profileMap.get(m.user_id) || null,
    })),
    resources: (resources || []).map((r) => ({
      ...r,
      profiles: profileMap.get(r.shared_by) || null,
    })),
  };
}

export async function shareGroupResource(userId, groupId, payload) {
  assertClient();
  const { data, error } = await supabase
    .from('group_resources')
    .insert({
      group_id: groupId,
      shared_by: userId,
      title: payload.title.trim(),
      resource_type: payload.resource_type === 'link' ? 'link' : 'note',
      url: payload.resource_type === 'link' ? (payload.url || '').trim() : null,
      content: (payload.content || '').trim(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteGroupResource(resourceId) {
  assertClient();
  const { error } = await supabase.from('group_resources').delete().eq('id', resourceId);
  if (error) throw error;
}
