/** Shown to signed-out visitors, on the way to the shared Progress Today sign-in page. */
export function SignIn() {
  return (
    <section className="auth" id="auth" hidden>
      <div className="authbox">
        <img className="authlogo" src="/memo-pad/logo.png" alt="Progress Today" />
        <h1>MemoPad</h1>
        <p className="tag">Did you get the message?</p>
        <p className="lead">Sign in with your Progress Today account. It&apos;s the same login as Progress Pad.</p>
        <a className="pill" id="authGo" href="/progress-pad/login?return=memo-pad">SIGN IN</a>
        <p className="authmsg" id="authMsg" />
        <p className="small">
          No account yet?{" "}
          <a href="/progress-pad/signup?return=memo-pad">Create one</a>
          . It works for Progress Pad and MemoPad.
        </p>
      </div>
    </section>
  );
}
