export const metadata = {
  title: 'Delete Account – GoJobSync',
  description: 'Request permanent deletion of your GoJobSync account and personal data.',
};

export default function DeleteAccountPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 text-slate-800">
      <h1 className="text-3xl font-bold text-[#14254F]">Delete Your GoJobSync Account</h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600">
        You can permanently delete your GoJobSync account and personal data directly in the mobile app
        or by submitting a request below.
      </p>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-[#14254F]">Option 1: Delete inside the GoJobSync app</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
          <li>Open the GoJobSync mobile app and sign in.</li>
          <li>Go to <strong>Profile</strong> &rarr; <strong>Settings &amp; Privacy</strong>.</li>
          <li>Tap <strong>Delete Account</strong> and confirm with your password.</li>
        </ol>
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-[#14254F]">Option 2: Request deletion without the app</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Send an email from your registered email address to{' '}
          <a href="mailto:support@gojobsync.com?subject=Account%20Deletion%20Request" className="font-semibold text-[#0E7C86] underline">
            support@gojobsync.com
          </a>{' '}
          with the subject <strong>Account Deletion Request</strong>. Requests are verified and processed within 7 days.
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-6">
        <h2 className="text-lg font-semibold text-[#14254F]">What gets deleted</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
          <li>Your profile details (name, email, phone, skills, education, work experience).</li>
          <li>Your uploaded resumes and profile photo from secure storage.</li>
          <li>Your saved jobs, messages, and active session/push tokens.</li>
          <li>For company accounts: your employer profile and posted job listings.</li>
        </ul>
      </section>
    </main>
  );
}

