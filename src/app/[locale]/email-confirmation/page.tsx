import { Suspense } from "react";
import EmailConfirmation from "@/components/EmailConfirmation";
import { getDictionary } from "@/i18n/dictionaries";
import { defaultLocale, isValidLocale, LocaleParams, locales } from "@/i18n/i18n-config";
import GlobalLoading from "@/app/loading";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function EmailConfirmationSuccess({ params }: { params: LocaleParams }) {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale).email_confirmation;

  return (
    <Suspense fallback={<GlobalLoading />}>
      <EmailConfirmation locale={locale} dict={dict} />
    </Suspense>
  );
}
