'use client';

import { useState } from 'react';
import { Check, Copy, QrCode } from 'lucide-react';
import { toast } from 'sonner';
import { basePath } from '@/lib/api';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';

const WIFI_SSID = 'SloaneGuest';
const WIFI_PASSWORD = 'Sloane2025';

export function WifiCard() {
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(WIFI_PASSWORD);
      setCopied(true);
      toast.success('رمز وای‌فای کپی شد');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error('کپی خودکار انجام نشد؛ می‌توانید دستی انتخاب کنید.');
    }
  }

  return (
    <section className="venue-contact-block venue-wifi-block" aria-label="وای‌فای">
      <div className="venue-contact-intro">
        <h3>وای‌فای</h3>
        <p>در سالن و لابی در دسترس است.</p>
      </div>

      <div className="venue-contact-links">
        <button
          type="button"
          className="venue-action"
          onClick={() => void copyPassword()}
          aria-label={`کپی رمز وای‌فای ${WIFI_PASSWORD}`}
        >
          <span className="venue-contact-name">
            <small>شبکه</small>
            <strong dir="ltr">{WIFI_SSID}</strong>
          </span>
          <span className="venue-contact-phone-icon" aria-hidden="true">
            {copied ? <Check size={17} strokeWidth={1.8} /> : <Copy size={16} strokeWidth={1.7} />}
          </span>
          <span className="venue-contact-number">
            {copied ? (
              'رمز کپی شد ✓'
            ) : (
              <>
                رمز: <span dir="ltr">{WIFI_PASSWORD}</span>
              </>
            )}
          </span>
        </button>

        <button
          type="button"
          className="venue-action"
          onClick={() => setQrOpen(true)}
          aria-label="نمایش کد QR برای اشتراک وای‌فای با گوشی دیگر"
        >
          <span className="venue-contact-name">
            <small>اشتراک با</small>
            <strong>کد QR</strong>
          </span>
          <span className="venue-contact-phone-icon" aria-hidden="true">
            <QrCode size={17} strokeWidth={1.7} />
          </span>
          <span className="venue-contact-number">اسکن با گوشی دیگر</span>
        </button>
      </div>

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="wifi-qr-dialog">
          <div className="wifi-qr-icon" aria-hidden="true">
            <QrCode size={22} strokeWidth={1.7} />
          </div>
          <DialogTitle>اشتراک وای‌فای</DialogTitle>
          <DialogDescription>
            این کد را با گوشی دیگری اسکن کنید تا به <strong dir="ltr">{WIFI_SSID}</strong> وصل شود.
          </DialogDescription>
          <div className="wifi-qr-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${basePath}/images/sloane-wifi-qr.svg`}
              alt="کد QR اتصال به وای‌فای SloaneGuest"
              width={220}
              height={220}
            />
          </div>
          <p className="wifi-qr-password" dir="ltr">
            Wi-Fi password: <strong>{WIFI_PASSWORD}</strong>
          </p>
        </DialogContent>
      </Dialog>
    </section>
  );
}
