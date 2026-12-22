'use server';

import type { components } from '@v-inveztor/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { bearer, getProfile, identityClient } from '../../lib/identity';
import { readSession } from '../../lib/session';

type CreateRequest = components['schemas']['CreateOrganizationRequest'];
type Organization = components['schemas']['Organization'];
type Feedback = { error?: string; organization?: Pick<Organization, 'legalName' | 'status'> };

const throttled = 'Too many requests. Wait a moment and try again.';
const forbidden = 'You do not have permission to create an organization.';
const unconfirmed = 'We could not confirm creation. Wait a moment before trying again.';
const textField = z
  .string()
  .trim()
  .regex(/^[^\u0000\uD800-\uDFFF]*$/u);
const organizationInput = z.object({
  legalName: textField.min(2).max(200),
  type: z.enum(['vendor', 'investor', 'corporate', 'other'] satisfies CreateRequest['type'][]),
  tradingName: textField.max(200).optional(),
  registrationNumber: textField.max(100).optional(),
});

export async function createOrganization(form: FormData): Promise<Feedback> {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');

  const input = organizationInput.safeParse({
    legalName: form.get('legalName'),
    type: form.get('type'),
    tradingName: form.get('tradingName') ?? undefined,
    registrationNumber: form.get('registrationNumber') ?? undefined,
  });
  if (!input.success) return { error: 'Check your organization details and try again.' };

  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) return { error: forbidden };
  if (status === 429) return { error: throttled };
  if (!profile) return { error: 'Could not load your account. Try again.' };
  if (profile.id !== form.get('profileId')) {
    return { error: 'The signed-in account has changed. Reload the page and try again.' };
  }

  const { legalName, type, tradingName, registrationNumber } = input.data;
  let responseStatus: number;
  try {
    const { data, response } = await identityClient().POST('/organizations', {
      headers: bearer(access),
      body: {
        legalName,
        type,
        ...(tradingName ? { tradingName } : {}),
        ...(registrationNumber ? { registrationNumber } : {}),
      },
    });
    if (response.status === 201 && data?.success) {
      return { organization: { legalName: data.data.legalName, status: data.data.status } };
    }
    responseStatus = response.status;
  } catch {
    // The API may have committed the organization before the response was lost.
    return { error: unconfirmed };
  }
  if (responseStatus === 401) redirect('/sign-in?expired=1');
  if (responseStatus === 403) return { error: forbidden };
  if (responseStatus === 409)
    return { error: 'You already belong to an organization with this legal name.' };
  if (responseStatus === 400 || responseStatus === 422) {
    return { error: 'Check your organization details and try again.' };
  }
  if (responseStatus === 429) return { error: throttled };
  return { error: unconfirmed };
}

const organizationUpdate = z.object({
  legalName: textField.min(2).max(200).optional(),
  tradingName: textField.transform((value) => value || null).optional(),
  registrationNumber: textField.transform((value) => value || null).optional(),
}) satisfies z.ZodType<components['schemas']['UpdateOrganizationRequest']>;

export async function updateOrganization(
  organizationId: string,
  profileId: string,
  form: FormData,
): Promise<{ error?: string; saved?: boolean }> {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');
  if (!z.uuid().safeParse(organizationId).success) return { error: 'Organization unavailable.' };

  const input = organizationUpdate.safeParse({
    legalName: form.get('legalName') ?? undefined,
    tradingName: form.get('tradingName') ?? undefined,
    registrationNumber: form.get('registrationNumber') ?? undefined,
  });
  if (!input.success) return { error: 'Check your organization details and try again.' };
  const { legalName, tradingName, registrationNumber } = input.data;
  const patch: components['schemas']['UpdateOrganizationRequest'] = {
    ...(legalName === undefined ? {} : { legalName }),
    ...(tradingName === undefined ? {} : { tradingName }),
    ...(registrationNumber === undefined ? {} : { registrationNumber }),
  };
  if (Object.keys(patch).length === 0) return { error: 'Change at least one field before saving.' };

  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) return { error: 'You do not have permission to edit this organization.' };
  if (status === 429) return { error: throttled };
  if (!profile) return { error: 'Could not load your account. Try again.' };
  if (profile.id !== profileId) {
    return { error: 'The signed-in account has changed. Reload the page and try again.' };
  }

  const unknownOutcome =
    'We could not confirm the update. Check organization details before trying again.';
  let responseStatus: number;
  try {
    const { data, response } = await identityClient().PATCH('/organizations/{organizationId}', {
      headers: bearer(access),
      params: { path: { organizationId } },
      body: patch,
    });
    responseStatus = response.status;
    if (responseStatus === 200 && data?.success) {
      revalidatePath('/organizations');
      revalidatePath(`/organizations/${organizationId}`);
      return { saved: true };
    }
  } catch {
    return { error: unknownOutcome };
  }

  if (responseStatus === 401) redirect('/sign-in?expired=1');
  if (responseStatus === 403)
    return { error: 'Only owners and admins can edit this organization.' };
  if (responseStatus === 404) return { error: 'Organization unavailable.' };
  if (responseStatus === 409)
    return { error: 'You already belong to another organization with this legal name.' };
  if (responseStatus === 400 || responseStatus === 422) {
    return { error: 'Check your organization details and try again.' };
  }
  if (responseStatus === 429) return { error: throttled };
  return { error: unknownOutcome };
}

const inviteInput = z.object({
  email: z.email().max(320),
  role: z.enum([
    'admin',
    'finance',
    'member',
    'viewer',
  ] satisfies components['schemas']['InviteMemberRequest']['role'][]),
});

export async function inviteOrganizationMember(
  organizationId: string,
  profileId: string,
  form: FormData,
): Promise<{
  error?: string;
  invitation?: Pick<components['schemas']['Invitation'], 'email' | 'status' | 'expiresAt'>;
}> {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');
  if (!z.uuid().safeParse(organizationId).success) return { error: 'Organization unavailable.' };

  const email = form.get('email');
  const input = inviteInput.safeParse({
    email: typeof email === 'string' ? email.trim() : email,
    role: form.get('role'),
  });
  if (!input.success) return { error: 'Enter a valid email address and select a role.' };

  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) return { error: 'You do not have permission to invite members.' };
  if (status === 429) return { error: throttled };
  if (!profile) return { error: 'Could not load your account. Try again.' };
  if (profile.id !== profileId) {
    return { error: 'The signed-in account has changed. Reload the page and try again.' };
  }

  const unknownOutcome = 'We could not confirm the invitation. Wait a moment before trying again.';
  let responseStatus: number;
  try {
    const { data, response } = await identityClient().POST(
      '/organizations/{organizationId}/members/invitations',
      {
        headers: bearer(access),
        params: { path: { organizationId } },
        body: input.data,
      },
    );
    responseStatus = response.status;
    if (responseStatus === 201 && data?.success) {
      const { email, status, expiresAt } = data.data;
      return { invitation: { email, status, expiresAt } };
    }
  } catch {
    return { error: unknownOutcome };
  }

  if (responseStatus === 401) redirect('/sign-in?expired=1');
  if (responseStatus === 403) return { error: 'Only owners and admins can invite members.' };
  if (responseStatus === 404) return { error: 'Organization unavailable.' };
  if (responseStatus === 409)
    return {
      error: 'This address already has a membership or a pending invitation for this organization.',
    };
  if (responseStatus === 400 || responseStatus === 422) {
    return { error: 'Check the email address and role, then try again.' };
  }
  if (responseStatus === 429) return { error: throttled };
  return { error: unknownOutcome };
}

const memberRole = z.enum([
  'admin',
  'finance',
  'member',
  'viewer',
] satisfies components['schemas']['UpdateMemberRoleRequest']['role'][]);

export async function updateOrganizationMember(
  organizationId: string,
  memberId: string,
  profileId: string,
  form: FormData,
): Promise<{ error?: string; saved?: boolean }> {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');
  if (!z.uuid().safeParse(organizationId).success || !z.uuid().safeParse(memberId).success) {
    return { error: 'Team member unavailable.' };
  }

  const role = memberRole.safeParse(form.get('role'));
  if (!role.success) return { error: 'Select a valid role.' };

  const forbidden = 'Only organization owners and admins can change member roles.';
  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) return { error: forbidden };
  if (status === 429) return { error: throttled };
  if (!profile) return { error: 'Could not load your account. Try again.' };
  if (profile.id !== profileId) {
    return { error: 'The signed-in account has changed. Reload the page and try again.' };
  }

  const unknownOutcome = 'We could not confirm the role change. Reload Team before trying again.';
  let responseStatus: number;
  try {
    const { data, response } = await identityClient().PATCH(
      '/organizations/{organizationId}/members/{memberId}',
      {
        headers: bearer(access),
        params: { path: { organizationId, memberId } },
        body: { role: role.data },
      },
    );
    responseStatus = response.status;
    if (responseStatus === 200 && data?.success) {
      revalidatePath(`/organizations/${organizationId}/members`);
      return { saved: true };
    }
  } catch {
    return { error: unknownOutcome };
  }

  if (responseStatus === 401) redirect('/sign-in?expired=1');
  if (responseStatus === 403) return { error: forbidden };
  if (responseStatus === 404) return { error: 'Team member unavailable.' };
  if (responseStatus === 409) return { error: 'An owner’s role cannot be changed.' };
  if (responseStatus === 400 || responseStatus === 422) return { error: 'Select a valid role.' };
  if (responseStatus === 429) return { error: throttled };
  return { error: unknownOutcome };
}

export async function removeOrganizationMember(
  organizationId: string,
  memberId: string,
  profileId: string,
): Promise<{ error?: string }> {
  const { access } = await readSession();
  if (!access) redirect('/sign-in?expired=1');

  const unavailable = 'Team member unavailable.';
  if (!z.uuid().safeParse(organizationId).success || !z.uuid().safeParse(memberId).success) {
    return { error: unavailable };
  }

  const forbidden = 'Only organization owners and admins can remove members.';
  const { profile, status } = await getProfile(access);
  if (status === 401) redirect('/sign-in?expired=1');
  if (status === 403) return { error: forbidden };
  if (status === 429) return { error: throttled };
  if (!profile) return { error: 'Could not load your account. Try again.' };
  if (profile.id !== profileId) {
    return { error: 'The signed-in account has changed. Reload the page and try again.' };
  }

  const unknownOutcome = 'We could not confirm removal. Reload Team before trying again.';
  let responseStatus: number;
  try {
    const { response } = await identityClient().DELETE(
      '/organizations/{organizationId}/members/{memberId}',
      {
        headers: bearer(access),
        params: { path: { organizationId, memberId } },
      },
    );
    responseStatus = response.status;
  } catch {
    return { error: unknownOutcome };
  }

  if (responseStatus === 204) {
    revalidatePath(`/organizations/${organizationId}/members`);
    return {};
  }
  if (responseStatus === 401) redirect('/sign-in?expired=1');
  if (responseStatus === 403) return { error: forbidden };
  if (responseStatus === 400 || responseStatus === 404 || responseStatus === 422) {
    return { error: unavailable };
  }
  if (responseStatus === 409) return { error: 'An owner cannot be removed.' };
  if (responseStatus === 429) return { error: throttled };
  return { error: unknownOutcome };
}
