import type { ProjectType } from "@/lib/types";

export interface SampleInquiry {
  id: string;
  label: string;
  channel: string;
  suggestedType: ProjectType;
  summary: string;
  text: string;
}

export const SAMPLE_INQUIRIES: SampleInquiry[] = [
  {
    id: "canonical-modern-website",
    label: "Modern website request",
    channel: "Short email",
    suggestedType: "marketing_site",
    summary: "The classic five-word brief hiding page count, assets, and deadline gaps.",
    text: "Build a modern website quickly.",
  },
  {
    id: "whatsapp-ecommerce",
    label: "WhatsApp e-commerce brief",
    channel: "WhatsApp DM",
    suggestedType: "ecommerce",
    summary: "Informal store inquiry with SKU counts, payment notes, and subjective styling.",
    text: "Hey! We need a clean, sleek e-commerce website for our studio ceramics brand — around 30 products with size/glaze options. Need card checkout and easy inventory updates. Photos are mostly ready. Can we launch ASAP before next month's pop-up? Reach me at maya@kilnstudio.example if you need details.",
  },
  {
    id: "hinglish-booking-portal",
    label: "Hinglish booking portal",
    channel: "Chat forward",
    suggestedType: "web_app_saas",
    summary: "Mixed Hinglish/English SaaS request with hidden auth, billing, and urgency.",
    text: "Bhai ek simple web app banana hai like Airbnb for booking our co-working desks and meeting rooms. Users login karke slots book kar sakein, Razorpay payments chahiye aur admin dashboard bhi. Keep it user-friendly and mobile-friendly, bas jaldi live kar do this week if possible!",
  },
];
