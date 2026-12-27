/** Shown for a moment to signed-out visitors, on the way to MemoPad's sign-in page. */
export function SignIn() {
  return (
    <section className="auth" id="auth" hidden>
      <div className="authbox">
        <img className="authlogo" src="/memo-pad/logo.png" alt="Progress Today" />
        <h1>MemoPad</h1>
        <p className="tag">Did you get the message?</p>
        <a className="pill" id="authGo" href="/memo-pad/signin">SIGN IN</a>
        <p className="authmsg" id="authMsg" />
        <p className="small">
          No account yet? <a href="/memo-pad/signup">Create one</a>
        </p>
      </div>
    </section>
  );
}
