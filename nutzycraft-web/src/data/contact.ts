export interface SocialLink {
  id: 'facebook' | 'instagram' | 'linkedin' | 'whatsapp';
  label: string;
  href: string;
}

export const NUTZYCRAFT_CONTACT = {
  companyName: 'Nutzycraft Pvt Ltd',
  brandName: 'NutzyCraft',
  location: 'Sri Lanka',
  phoneDisplay: '+94 76 689 9735',
  phoneHref: 'tel:+94766899735',
  whatsappNumber: '94766899735',
  email: 'info@nutzycraft.com',
  emailHref: 'mailto:info@nutzycraft.com',
  businessHours: 'Mon – Fri, 9:00 AM – 6:00 PM',
  timezone: 'SLST (UTC+5:30)',
  copyrightYear: 2026,
  socials: [
    {
      id: 'facebook',
      label: 'Facebook',
      href: 'https://www.facebook.com/share/1ZJZodYPV1/?mibextid=wwXIfr',
    },
    {
      id: 'instagram',
      label: 'Instagram',
      href: 'https://www.instagram.com/nutzycraft?igsh=eXg3YWRmdWplMTcw&utm_source=qr',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/company/nutzycraft/',
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: 'https://whatsapp.com/channel/0029Vb7MY8P8V0tf5Oi2zA2C',
    },
  ] as SocialLink[],
} as const;

export function buildWhatsappUrl(message: string): string {
  return `https://wa.me/${NUTZYCRAFT_CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoUrl(subject: string, body: string): string {
  return `mailto:${NUTZYCRAFT_CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
