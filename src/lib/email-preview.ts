import {
  renderFormalPaymentEmail,
  type EmailTemplateVars,
} from "./email-template";

export function buildPreviewEmail(
  subjectTemplate: string,
  bodyTemplate: string,
  vars: EmailTemplateVars,
  bannerUrl?: string | null
): { subject: string; html: string } {
  const { subject, html } = renderFormalPaymentEmail(
    subjectTemplate,
    bodyTemplate,
    vars,
    { bannerSrc: bannerUrl, strictUrl: false }
  );
  return { subject, html };
}
