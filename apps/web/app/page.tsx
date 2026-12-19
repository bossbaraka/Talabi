export default function HomePage() {
  return (
    <main className="page-shell">
      <header className="masthead">
        <a className="wordmark" href="/" aria-label="طلباتي — الصفحة الرئيسية">
          طلباتي<span aria-hidden="true">.</span>
        </a>
        <span className="phase-label">الأساس الهندسي</span>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">منصة لوجستية قيد الإعداد</p>
        <h1 id="page-title">نؤسّس التوصيل على خطوات موثوقة.</h1>
        <p className="summary">
          تُبنى خدمات العملاء والشركات تدريجياً على أساس آمن. لا تنشئ هذه الصفحة طلبات، ولا تنفّذ
          مدفوعات أو تتبّعاً حقيقياً.
        </p>
        <a className="prototype-link" href="/prototype/">
          استعراض النموذج التجريبي
          <span className="link-note">بيانات محلية غير حقيقية</span>
        </a>
      </section>

      <footer className="footer">
        <span>طلباتي · Talabi</span>
        <span>لا تستخدم النموذج التجريبي لإدخال بيانات شخصية حقيقية.</span>
      </footer>
    </main>
  );
}
