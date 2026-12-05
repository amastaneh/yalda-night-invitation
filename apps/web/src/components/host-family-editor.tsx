'use client';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { requestApi } from '@/lib/transport';
import { vehicleExamples } from '@/lib/vehicle-display';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import {
  giftOptions,
  giftDetailOptions,
  type GiftDetails,
} from '../../../../packages/shared/src/party';
import type { Attendance, Vehicle } from '../../../../packages/shared/src';
export type ManagedFamily = {
  id?: number;
  slug: string;
  name: string;
  revision?: number;
  active?: boolean;
  members: { id?: string; name: string; status: Attendance }[];
  gifts: string[];
  giftDetails?: GiftDetails;
  vehicle?: Vehicle | null;
  reservedParkingNumber?: number | null;
};
const attendance: Record<Attendance, string> = {
  pending: 'بی‌پاسخ',
  attending: 'می‌آید',
  declined: 'نمی‌آید',
  maybe: 'شاید',
};
export function HostFamilyEditor({
  family,
  onClose,
  onSaved,
}: {
  family: ManagedFamily;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState(structuredClone(family));
  const [parkingNumber, setParkingNumber] = useState(String(family.reservedParkingNumber ?? ''));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="host-editor">
        <DialogTitle>{family.id ? 'ویرایش خانواده' : 'دعوت یک خانوادهٔ جدید'}</DialogTitle>
        <DialogDescription>نام‌ها، حضور، پذیرایی و خودرو را اینجا مدیریت کنید.</DialogDescription>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            try {
              await requestApi('/api/party', '/host/family', null, {
                ...form,
                reservedParkingNumber: parkingNumber ? Number(parkingNumber) : null,
                gifts: form.gifts.map((kind) => ({
                  kind,
                  detail: form.giftDetails?.[kind as keyof GiftDetails],
                })),
              });
              await onSaved();
              onClose();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy}>
            <div className="host-edit-pair">
              <label>
                نام خانواده
                <input
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <label>
                کد دعوت
                <input
                  aria-label="کد دعوت"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  dir="ltr"
                  readOnly={!!family.id}
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                />
                {!family.id && <small>۶ رقم؛ مثلاً ۴۸۲۷۱۵ با اعداد انگلیسی</small>}
              </label>
            </div>
            <h3>اعضای خانواده</h3>
            {form.members.map((member, index) => (
              <div className="host-edit-member" key={member.id || `new-${index}`}>
                <input
                  aria-label={`نام عضو ${index + 1}`}
                  required
                  maxLength={100}
                  value={member.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      members: form.members.map((m, i) =>
                        i === index ? { ...m, name: e.target.value } : m,
                      ),
                    })
                  }
                />
                <select
                  aria-label={`حضور عضو ${index + 1}`}
                  value={member.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      members: form.members.map((m, i) =>
                        i === index ? { ...m, status: e.target.value as Attendance } : m,
                      ),
                    })
                  }
                >
                  {Object.entries(attendance).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={`حذف عضو ${index + 1}`}
                  disabled={form.members.length === 1}
                  onClick={() =>
                    setForm({ ...form, members: form.members.filter((_, i) => i !== index) })
                  }
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="host-button"
              onClick={() =>
                setForm({ ...form, members: [...form.members, { name: '', status: 'pending' }] })
              }
            >
              <Plus size={16} />
              افزودن عضو
            </button>
            <h3>
              پذیرایی و هدیه <small>حداکثر دو انتخاب</small>
            </h3>
            <div className="host-edit-gifts">
              {giftOptions.map((option) => {
                const selected = form.gifts.includes(option.id);
                const details = giftDetailOptions[option.id as keyof GiftDetails];
                return (
                  <div key={option.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={!selected && form.gifts.length >= 2}
                        onChange={() =>
                          setForm({
                            ...form,
                            gifts: selected
                              ? form.gifts.filter((g) => g !== option.id)
                              : [...form.gifts, option.id],
                          })
                        }
                      />
                      {option.title}
                    </label>
                    {selected && details && (
                      <select
                        aria-label={`نوع ${option.title}`}
                        value={form.giftDetails?.[option.id as keyof GiftDetails] || details[0]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            giftDetails: { ...form.giftDetails, [option.id]: e.target.value },
                          })
                        }
                      >
                        {details.map((d) => (
                          <option key={d}>{d}</option>
                        ))}
                      </select>
                    )}
                  </div>
                );
              })}
            </div>
            <label className="host-edit-vehicle-toggle">
              <input
                type="checkbox"
                checked={!!form.vehicle}
                onChange={(e) =>
                  setForm({
                    ...form,
                    vehicle: e.target.checked ? { brand: '', color: '', plate: '' } : null,
                  })
                }
              />
              پارکینگ نیاز دارند
            </label>
            <div className="host-edit-pair host-edit-vehicle">
              {form.vehicle &&
                (['brand', 'color', 'plate'] as const).map((field) => (
                  <label key={field}>
                    {{ brand: 'برند و مدل', color: 'رنگ', plate: 'پلاک' }[field]}
                    <input
                      required
                      maxLength={field === 'brand' ? 161 : field === 'plate' ? 20 : 40}
                      dir="ltr"
                      placeholder={vehicleExamples[field]}
                      value={form.vehicle![field]}
                      onChange={(e) =>
                        setForm({ ...form, vehicle: { ...form.vehicle!, [field]: e.target.value } })
                      }
                    />
                  </label>
                ))}
              <label>
                شمارهٔ پارکینگ رزروشده
                <input
                  inputMode="numeric"
                  pattern="[0-9]+"
                  maxLength={10}
                  dir="ltr"
                  value={parkingNumber}
                  onChange={(e) =>
                    setParkingNumber(
                      e.target.value.replace(/[۰-۹٠-٩]/g, (digit) =>
                        String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(digit) % 10),
                      ),
                    )
                  }
                />
              </label>
            </div>
            {family.id && (
              <label className="host-edit-vehicle-toggle">
                <input
                  type="checkbox"
                  checked={form.active !== false}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                دعوت‌نامه فعال باشد
              </label>
            )}
            {error && (
              <p className="host-notice" role="alert">
                {error}
              </p>
            )}
            <div className="host-edit-actions">
              <button className="host-button" type="submit">
                {busy ? 'در حال ذخیره…' : 'ذخیرهٔ اطلاعات'}
              </button>
              <button className="host-button" type="button" onClick={onClose}>
                انصراف
              </button>
            </div>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
