import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Copy, Check, UserPlus, Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminUsersApi, InvitePayload } from './api';
import { foodApi } from '../food/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';

export const RESTAURANT_ADMIN = 'restaurant_admin';

// Partner login form: restaurant + mobile instead of an email.
type FormValues = InvitePayload & { restaurantId?: string; mobile?: string };

const ROLES = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'ops_manager', label: 'Ops Manager' },
  { value: 'catalog_mgr', label: 'Catalog Manager' },
  { value: 'marketing',   label: 'Marketing' },
  { value: 'support',     label: 'Support' },
  { value: 'finance',     label: 'Finance' },
  // Not a users-table role: creates a partner login (restaurant_staff) that
  // can run only the restaurant picked below.
  { value: RESTAURANT_ADMIN, label: 'Restaurant Admin' },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export function InviteAdminModal({ open, onClose }: Props) {
  const qc = useQueryClient();
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showPass, setShowPass] = useState(false);

  // Set when a restaurant login was made — shown on the success screen.
  const [partnerDone, setPartnerDone] = useState<{ restaurant: string; mobile: string; password: string } | null>(null);

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<FormValues>({
    defaultValues: { role: 'support' },
  });
  const isPartner = watch('role') === RESTAURANT_ADMIN;

  const restaurants = useQuery({
    queryKey: ['food-restaurants'],
    queryFn: foodApi.list,
    enabled: open && isPartner,
  });

  const partner = useMutation({
    mutationFn: (d: FormValues) =>
      foodApi.createStaff(Number(d.restaurantId), { name: d.name, mobile: d.mobile ?? '', password: d.password }),
    onSuccess: (staff, d) => {
      qc.invalidateQueries({ queryKey: ['restaurant-staff-all'] });
      const r = restaurants.data?.find(x => x.id === Number(d.restaurantId));
      setPartnerDone({ restaurant: r?.name ?? 'Restaurant', mobile: staff.mobile, password: d.password });
    },
  });
  const onSubmit = (d: FormValues) => {
    if (isPartner) {
      partner.mutate(d);
    } else {
      const { restaurantId: _r, mobile: _m, ...payload } = d;
      invite.mutate(payload);
    }
  };

  const invite = useMutation({
    mutationFn: adminUsersApi.invite,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      setTempPassword(data.tempPassword);
    },
  });

  const active = isPartner ? partner : invite;

  const handleClose = () => {
    reset();
    setTempPassword(null);
    setPartnerDone(null);
    partner.reset();
    setCopied(false);
    invite.reset();
    onClose();
  };

  const copy = () => {
    const text = partnerDone
      ? `Jhatpats restaurant login\n${window.location.origin}/login\nMobile: ${partnerDone.mobile}\nPassword: ${partnerDone.password}`
      : tempPassword;
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && handleClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[calc(100%-2rem)] max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-xl p-5 sm:p-6 focus:outline-none">

          {/* Header */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                <UserPlus size={16} className="text-[#EA580C]" />
              </div>
              <div>
                <Dialog.Title className="text-sm font-semibold text-slate-900">Invite Admin</Dialog.Title>
                <p className="text-xs text-slate-400">New admin ka account banao</p>
              </div>
            </div>
            <button onClick={handleClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors">
              <X size={16} />
            </button>
          </div>

          {/* Success — restaurant login made */}
          {partnerDone ? (
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-2">
                  <Check size={18} className="text-green-600" />
                </div>
                <p className="text-sm font-semibold text-green-800 mb-0.5">{partnerDone.restaurant} is now an admin</p>
                <p className="text-xs text-green-600">Share these details with the restaurant on WhatsApp</p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm space-y-1.5">
                <div className="flex justify-between gap-3"><span className="text-slate-500">Login link</span><span className="font-medium text-slate-800 truncate">{window.location.origin}/login</span></div>
                <div className="flex justify-between gap-3"><span className="text-slate-500">Mobile</span><span className="font-mono text-slate-800">{partnerDone.mobile}</span></div>
                <div className="flex justify-between gap-3"><span className="text-slate-500">Password</span><span className="font-mono text-slate-800">{partnerDone.password}</span></div>
              </div>
              <p className="text-xs text-slate-400">They can only see their own restaurant's orders, menu and earnings — not the rest of the admin panel.</p>

              <div className="flex gap-2">
                <Button onClick={copy} variant="outline" className="flex-1">
                  {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy details</>}
                </Button>
                <Button onClick={handleClose} className="flex-1">Done</Button>
              </div>
            </div>
          ) : tempPassword ? (
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-2">
                  <Check size={18} className="text-green-600" />
                </div>
                <p className="text-sm font-semibold text-green-800 mb-0.5">Admin invited successfully!</p>
                <p className="text-xs text-green-600">Share the temporary password</p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 mb-1.5">Temporary Password</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono text-slate-800 select-all">
                    {tempPassword}
                  </code>
                  <button
                    onClick={copy}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors text-slate-500"
                  >
                    {copied ? <Check size={15} className="text-green-600" /> : <Copy size={15} />}
                  </button>
                </div>
                <p className="text-xs text-slate-400 mt-1.5">Admin will be required to change their password on first login</p>
              </div>

              <Button onClick={handleClose} className="w-full" variant="outline">Done</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1.5 block">Role *</label>
                <select
                  {...register('role', { required: true })}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-transparent"
                >
                  {ROLES.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1.5 block">Full Name *</label>
                <Input
                  placeholder="Priya Sharma"
                  {...register('name', { required: 'Name is required' })}
                />
                {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
              </div>

              {isPartner ? (
                <>
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1.5 block">Restaurant *</label>
                    <select
                      {...register('restaurantId', { required: 'Pick the restaurant' })}
                      className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-transparent"
                      defaultValue=""
                    >
                      <option value="" disabled>
                        {restaurants.isLoading ? 'Loading restaurants…' : 'Choose restaurant'}
                      </option>
                      {restaurants.data?.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                    {restaurants.data?.length === 0 && (
                      <p className="text-xs text-amber-600 mt-1">No restaurants yet — add one first under Food → Restaurants.</p>
                    )}
                    {errors.restaurantId && <p className="text-xs text-red-500 mt-1">{errors.restaurantId.message}</p>}
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1.5 block">Mobile Number *</label>
                    <Input
                      inputMode="tel"
                      placeholder="98xxxxxxxx"
                      {...register('mobile', {
                        required: 'Mobile is required',
                        validate: v => /^[6-9]\d{9}$/.test(String(v ?? '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')) || 'Enter a valid 10-digit mobile',
                      })}
                    />
                    <p className="text-xs text-slate-400 mt-1">The restaurant will log in with this number and password</p>
                    {errors.mobile && <p className="text-xs text-red-500 mt-1">{errors.mobile.message}</p>}
                  </div>
                </>
              ) : (
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1.5 block">Email Address *</label>
                <Input
                  type="email"
                  placeholder="priya@jhatpats.app"
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' },
                  })}
                />
                {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
              </div>
              )}

              <div>
                <label className="text-xs font-medium text-slate-600 mb-1.5 block">Password *</label>
                <div className="relative">
                  <Input
                    type={showPass ? 'text' : 'password'}
                    placeholder="Min 6 characters"
                    {...register('password', {
                      required: 'Password is required',
                      minLength: { value: 6, message: 'Min 6 characters' },
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.password && <p className="text-xs text-red-500 mt-1">{(errors.password as any).message}</p>}
              </div>


              {active.isError && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {(active.error as any)?.response?.data?.message || 'Something went wrong'}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <Button type="button" variant="outline" className="flex-1" onClick={handleClose}>
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={active.isPending}>
                  {active.isPending ? 'Creating...' : isPartner ? 'Create Login' : 'Send Invite'}
                </Button>
              </div>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
