import {
  renderFormalPaymentEmail,
  renderFormalPortfolioEmail,
  type EmailTemplateVars,
  type PortfolioEmailTemplateVars,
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

export function buildPreviewPortfolioEmail(
  subjectTemplate: string,
  bodyTemplate: string,
  vars: PortfolioEmailTemplateVars,
  bannerUrl?: string | null
): { subject: string; html: string } {
  const { subject, html } = renderFormalPortfolioEmail(
    subjectTemplate,
    bodyTemplate,
    vars,
    { bannerSrc: bannerUrl }
  );
  return { subject, html };
}
